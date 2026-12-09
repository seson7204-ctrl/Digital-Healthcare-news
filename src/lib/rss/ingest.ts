import { eq } from "drizzle-orm";
import { db } from "@/db";
import { articles, sources } from "@/db/schema";
import { FeedError, fetchFeed, type FeedItem } from "./fetch-feed";

const WINDOW_MS = 24 * 60 * 60 * 1000; // 지난 24시간
const MAX_PER_SOURCE = 10;

export type IngestResult = {
  added: number; // 새로 저장된 기사 수
  skipped: number; // 24시간 이내였지만 이미 저장되어 건너뛴 기사 수
  failed: { source: string; reason: string }[];
};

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

  const result: IngestResult = { added: 0, skipped: 0, failed: [] };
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
  return result;
}
