import Parser from "rss-parser";
import { parseMedline, PUBMED_SEARCH_PREFIX, pubmedFetchUrl } from "./pubmed";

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
    .replace(/^\s*npj Digital Medicine, Published online:[^;]*;\s*doi:\S+/, "")
    .trim();
  if (!text) return null;
  return text.length > SUMMARY_MAX ? `${text.slice(0, SUMMARY_MAX).trimEnd()}…` : text;
}

// 일부 국내 피드는 '2026-12-10 12:32:00'처럼 시간대 없이 한국 시각을 쓴다.
// 서버 시간대에 따라 달라지지 않도록 KST로 읽는다.
// Fierce Healthcare는 'Dec 9, 2026 3:56pm' 형식의 미국 동부 시각을 쓴다.
function toDate(pubDate: string | undefined, isoDate: string | undefined): Date | null {
  // Cochrane: 'Wed, 2026-12-09 • 00:00' (시간대 표시가 없어 UTC로 읽는다)
  const cochrane = pubDate?.match(/(\d{4}-\d{2}-\d{2}) • (\d{2}:\d{2})/);
  if (cochrane) return new Date(`${cochrane[1]}T${cochrane[2]}:00Z`);
  const local = pubDate?.trim().match(/^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2})$/);
  const us = pubDate?.trim().match(/^([A-Z][a-z]{2} \d{1,2}, \d{4}) (\d{1,2}):(\d{2})(am|pm)$/);
  if (us) return fromEasternTime(us[1], (Number(us[2]) % 12) + (us[4] === "pm" ? 12 : 0), us[3]);
  const raw = local ? `${local[1]}T${local[2]}+09:00` : isoDate;
  const date = raw ? new Date(raw) : null;
  return date && !Number.isNaN(date.getTime()) ? date : null;
}

// 미국 동부 시각을 UTC로 바꾼다. 서머타임에 따라 시차가 달라 Intl에서 읽는다.
function fromEasternTime(day: string, hour: number, minute: string): Date | null {
  const asUtc = new Date(`${day} ${hour}:${minute} UTC`);
  if (Number.isNaN(asUtc.getTime())) return null;
  const offset = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    timeZoneName: "longOffset",
  })
    .formatToParts(asUtc)
    .find((p) => p.type === "timeZoneName")
    ?.value.replace("GMT", ""); // 예: -05:00
  return new Date(`${asUtc.toISOString().slice(0, 19)}${offset}`);
}

// 제목·작성자를 <a> 태그로 감싼 피드는 파서가 객체로 돌려주므로 글자만 꺼낸다.
function toText(value: unknown): string {
  if (typeof value === "string") return value.trim();
  const link = (value as { a?: { _?: unknown }[] } | null | undefined)?.a?.[0]?._;
  return typeof link === "string" ? link.trim() : "";
}

// 실패 사유를 화면에 그대로 보여줄 수 있는 짧은 메시지로 던진다.
export class FeedError extends Error {}

async function download(url: string): Promise<string> {
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; DigitalHealthcareNewsReader/1.0)",
        Accept:
          "application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.8",
      },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });
    if (!res.ok) throw new FeedError(`HTTP ${res.status}`);
    return await res.text();
  } catch (e) {
    if (e instanceof FeedError) throw e;
    if (e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError")) {
      throw new FeedError("응답 시간 초과");
    }
    throw new FeedError("연결 실패");
  }
}

async function fetchPubmed(searchUrl: string): Promise<FeedItem[]> {
  const search = await download(searchUrl);
  try {
    const url = pubmedFetchUrl(search);
    if (!url) return [];
    return parseMedline(await download(url)).map((p) => ({
      url: p.url,
      titleOrig: p.title,
      summary: toPlainSummary(p.abstract),
      publishedAt: p.publishedAt,
      author: p.author,
    }));
  } catch (e) {
    if (e instanceof FeedError) throw e;
    throw new FeedError("피드 형식을 읽을 수 없음");
  }
}

export async function fetchFeed(feedUrl: string): Promise<FeedItem[]> {
  if (feedUrl.startsWith(PUBMED_SEARCH_PREFIX)) return fetchPubmed(feedUrl);
  const xml = await download(feedUrl);

  let feed: Awaited<ReturnType<typeof parser.parseString>>;
  try {
    feed = await parser.parseString(xml);
  } catch {
    throw new FeedError("피드 형식을 읽을 수 없음");
  }

  const items: FeedItem[] = [];
  for (const item of feed.items) {
    const url = item.link ? normalizeUrl(item.link) : null;
    const title = toText(item.title);
    if (!url || !title) continue; // 링크나 제목이 없으면 저장할 수 없다.
    items.push({
      url,
      titleOrig: title,
      // 논문 피드는 contentSnippet이 빈 문자열이거나 없어 ??가 아닌 ||로 넘어간다.
      summary: toPlainSummary(
        item.contentSnippet || item.summary || item["content:encodedSnippet"] || item.content,
      ),
      publishedAt: toDate(item.pubDate, item.isoDate),
      author: toText(item.creator ?? item.author) || null,
    });
  }
  return items;
}
