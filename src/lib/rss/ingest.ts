import { desc, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { articles, categories, sources } from "@/db/schema";
import { enrichArticles } from "@/lib/claude/enrich";
import { FeedError, fetchFeed, type FeedItem } from "./fetch-feed";

const WINDOW_MS = 24 * 60 * 60 * 1000; // 지난 24시간
const MAX_PER_SOURCE = 10;
const MAX_ENRICH_PER_RUN = 30; // 한 번에 Claude로 처리할 최대 기사 수 (서버리스 시간 제한 대비)

export type IngestResult = {
  added: number; // 새로 저장된 기사 수
  skipped: number; // 24시간 이내였지만 이미 저장되어 건너뛴 기사 수
  failed: { source: string; reason: string }[];
  translated: number; // 한국어 번역·요약·분류가 끝난 기사 수
  translateFailed: number; // Claude 처리에 실패해 원문 상태로 남은 기사 수 (다음 실행 때 재시도)
  translateAborted: boolean; // 번역 단계 자체가 시작되지 못함 (DB 오류 등)
};

// 아직 처리되지 않은(titleKo IS NULL) 기사를 Claude로 번역·요약·분류해 저장한다.
// 새로 저장된 기사와 이전에 실패했던 기사를 함께 처리한다.
async function enrichPending(): Promise<{ translated: number; failed: number }> {
  const pending = await db
    .select({
      id: articles.id,
      titleOrig: articles.titleOrig,
      summary: articles.summaryKo, // 번역 전에는 RSS 원문 요약이 들어 있다.
    })
    .from(articles)
    .where(isNull(articles.titleKo))
    .orderBy(desc(articles.publishedAt))
    .limit(MAX_ENRICH_PER_RUN);
  if (pending.length === 0) return { translated: 0, failed: 0 };

  const cats = await db.select().from(categories);
  const results = await enrichArticles(pending, cats);

  let translated = 0;
  let failed = 0;
  await Promise.all(
    results.map(async (r, i) => {
      if (r.status === "rejected") {
        failed++;
        console.error(`[enrich] 기사 ${pending[i].id} 실패`, r.reason);
        return;
      }
      try {
        await db
          .update(articles)
          .set({
            titleKo: r.value.titleKo,
            summaryKo: r.value.summaryKo,
            categoryId: r.value.categoryId,
          })
          .where(eq(articles.id, pending[i].id));
        translated++;
      } catch (e) {
        failed++;
        console.error(`[enrich] 기사 ${pending[i].id} 저장 실패`, e);
      }
    }),
  );
  return { translated, failed };
}

// 24시간 이내(발행일이 없으면 포함) 최신 순으로 최대 10건. 같은 피드 안의 URL 중복은 하나만 남긴다.
function pickRecent(items: FeedItem[], now: number): FeedItem[] {
  const unique = [...new Map(items.map((i) => [i.url, i])).values()];
  return unique
    .filter((i) => !i.publishedAt || now - i.publishedAt.getTime() <= WINDOW_MS)
    .sort((a, b) => (b.publishedAt?.getTime() ?? 0) - (a.publishedAt?.getTime() ?? 0))
    .slice(0, MAX_PER_SOURCE);
}

export async function ingestFeeds(): Promise<IngestResult> {
  const activeSources = await db.select().from(sources).where(eq(sources.active, true));
  const now = Date.now();

  const settled = await Promise.allSettled(
    activeSources.map(async (source) => {
      const picked = pickRecent(await fetchFeed(source.feedUrl), now);
      if (picked.length === 0) return { picked: 0, inserted: 0 };
      // url 유니크 제약이 중복을 막는다. 실제로 들어간 행만 RETURNING으로 돌아온다.
      const inserted = await db
        .insert(articles)
        .values(
          picked.map((i) => ({
            sourceId: source.id,
            url: i.url,
            titleOrig: i.titleOrig,
            summaryKo: i.summary, // 임시: 원문 요약. Claude 단계에서 한국어 요약으로 덮어쓴다.
            publishedAt: i.publishedAt,
            author: i.author,
          })),
        )
        .onConflictDoNothing({ target: articles.url })
        .returning({ id: articles.id });
      return { picked: picked.length, inserted: inserted.length };
    }),
  );

  const result: IngestResult = { added: 0, skipped: 0, failed: [], translated: 0, translateFailed: 0, translateAborted: false };
  settled.forEach((s, idx) => {
    const name = activeSources[idx].name;
    if (s.status === "fulfilled") {
      result.added += s.value.inserted;
      result.skipped += s.value.picked - s.value.inserted;
    } else {
      console.error(`[ingest] ${name} 실패`, s.reason);
      result.failed.push({
        source: name,
        reason: s.reason instanceof FeedError ? s.reason.message : "저장 중 오류",
      });
    }
  });

  // 저장이 끝난 뒤에 번역한다. Claude가 실패해도 원문 기사는 이미 저장되어 있다.
  try {
    const enriched = await enrichPending();
    result.translated = enriched.translated;
    result.translateFailed = enriched.failed;
  } catch (e) {
    console.error("[enrich] 처리 중단", e);
    result.translateAborted = true;
  }
  return result;
}
