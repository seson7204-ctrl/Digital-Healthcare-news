import Parser from "rss-parser";

// 피드 항목을 소스와 무관한 공통 형태로 바꾼 값.
export type FeedItem = {
  url: string;
  titleOrig: string;
  // RSS 원문 요약(태그 제거, 길이 제한). Claude 번역 단계 전까지 summaryKo에 임시로 쓴다.
  summary: string | null;
  publishedAt: Date | null;
  author: string | null;
};

const TIMEOUT_MS = 10_000;
const parser = new Parser();

const SUMMARY_MAX = 500;

// 같은 기사가 URL 표기만 달라 중복 저장되지 않도록 정규화한다.
// 추적 파라미터(utm_* 등)·해시 제거, 호스트 소문자화, 끝 슬래시 제거.
export function normalizeUrl(raw: string): string | null {
  let u: URL;
  try {
    u = new URL(raw.trim());
  } catch {
    return null;
  }
  if (u.protocol !== "http:" && u.protocol !== "https:") return null;
  u.hash = "";
  for (const key of [...u.searchParams.keys()]) {
    if (/^(utm_|mc_|fbclid$|gclid$|ref$)/i.test(key)) u.searchParams.delete(key);
  }
  u.searchParams.sort();
  if (u.pathname.length > 1) u.pathname = u.pathname.replace(/\/+$/, "");
  return u.toString();
}

function toPlainSummary(html: string | undefined): string | null {
  if (!html) return null;
  const text = html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&#8217;/g, "\u2019")
    .replace(/&#8230;|&hellip;/g, "\u2026")
    .replace(/\s+/g, " ")
    .replace(/The post .* appeared first on .*$/i, "")
    .trim();
  if (!text) return null;
  return text.length > SUMMARY_MAX ? `${text.slice(0, SUMMARY_MAX).trimEnd()}…` : text;
}

// 실패 사유를 화면에 그대로 보여줄 수 있는 짧은 메시지로 던진다.
export class FeedError extends Error {}

export async function fetchFeed(feedUrl: string): Promise<FeedItem[]> {
  let xml: string;
  try {
    const res = await fetch(feedUrl, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; DigitalHealthcareNewsReader/1.0)",
        Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.8",
      },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });
    if (!res.ok) throw new FeedError(`HTTP ${res.status}`);
    xml = await res.text();
  } catch (e) {
    if (e instanceof FeedError) throw e;
    if (e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError")) {
      throw new FeedError("응답 시간 초과");
    }
    throw new FeedError("연결 실패");
  }

  let feed: Awaited<ReturnType<typeof parser.parseString>>;
  try {
    feed = await parser.parseString(xml);
  } catch {
    throw new FeedError("피드 형식을 읽을 수 없음");
  }

  const items: FeedItem[] = [];
  for (const item of feed.items) {
    const url = item.link ? normalizeUrl(item.link) : null;
    const title = item.title?.trim();
    if (!url || !title) continue; // 링크나 제목이 없으면 저장할 수 없다.
    const date = item.isoDate ? new Date(item.isoDate) : null;
    items.push({
      url,
      titleOrig: title,
      summary: toPlainSummary(item.contentSnippet ?? item.summary ?? item.content),
      publishedAt: date && !Number.isNaN(date.getTime()) ? date : null,
      author: (item.creator ?? item.author)?.trim() || null,
    });
  }
  return items;
}
