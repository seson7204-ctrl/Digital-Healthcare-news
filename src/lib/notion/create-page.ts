import "server-only";

// 서버 전용. Notion API를 직접 호출한다. 토큰은 클라이언트에 노출하지 않는다.
const API = "https://api.notion.com/v1";
const VERSION = "2025-09-03";
const TEXT_LIMIT = 2000; // Notion 텍스트 객체 하나의 최대 길이

/** 화면에 그대로 보여줘도 되는 오류. */
export class NotionError extends Error {}

export type NotionArticle = {
  title: string;
  summary: string | null;
  url: string;
  category: string | null;
  sourceName: string;
  publishedAt: Date | null;
};

async function notion<T>(path: string, body?: unknown): Promise<T> {
  const token = process.env.NOTION_API_TOKEN;
  if (!token) throw new NotionError("NOTION_API_TOKEN가 설정되어 있지 않습니다.");

  const res = await fetch(`${API}${path}`, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      "Notion-Version": VERSION,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(15_000),
  });
  if (res.ok) return res.json() as Promise<T>;

  console.error("Notion API 오류", res.status, await res.text());
  if (res.status === 401) throw new NotionError("Notion 토큰이 올바르지 않습니다.");
  if (res.status === 403 || res.status === 404) {
    throw new NotionError("Notion 데이터베이스에 접근할 수 없습니다. DB ID와 연결 공유를 확인해 주세요.");
  }
  throw new NotionError(`Notion 저장에 실패했습니다. (${res.status})`);
}

const richText = (content: string) => [{ text: { content: content.slice(0, TEXT_LIMIT) } }];

/** 대상 데이터베이스에 기사 1건을 추가하고 만들어진 페이지 ID를 돌려준다. */
export async function createNotionPage(article: NotionArticle): Promise<string> {
  const databaseId = process.env.NOTION_DATABASE_ID;
  if (!databaseId) throw new NotionError("NOTION_DATABASE_ID가 설정되어 있지 않습니다.");

  // 행은 데이터베이스가 아니라 그 안의 데이터 소스에 추가한다.
  const database = await notion<{ data_sources: { id: string }[] }>(`/databases/${databaseId}`);
  const dataSourceId = database.data_sources[0]?.id;
  if (!dataSourceId) throw new NotionError("Notion 데이터베이스에 데이터 소스가 없습니다.");

  // 발행일·소스는 데이터베이스에 속성이 없어 본문에 적는다.
  const published = article.publishedAt
    ? new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Seoul" }).format(article.publishedAt)
    : null;
  const note = [article.sourceName, published && `발행일 ${published}`].filter(Boolean).join(" · ");

  const page = await notion<{ id: string }>("/pages", {
    parent: { type: "data_source_id", data_source_id: dataSourceId },
    properties: {
      제목: { title: richText(article.title) },
      요약: { rich_text: article.summary ? richText(article.summary) : [] },
      출처: { url: article.url },
      // 없는 선택지는 Notion이 새로 만든다. 선택지 이름에는 쉼표를 쓸 수 없다.
      카테고리: {
        multi_select: article.category ? [{ name: article.category.replaceAll(",", " ") }] : [],
      },
    },
    children: [{ type: "paragraph", paragraph: { rich_text: richText(note) } }],
  });
  return page.id;
}
