import { and, count, desc, eq, ilike, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { articles, categories, notionSaves, sources } from "@/db/schema";

export const PAGE_SIZE = 9;

export type NewsItem = {
  id: number;
  titleKo: string;
  summaryKo: string | null;
  url: string;
  publishedAt: Date | null;
  categoryId: number | null;
  categoryName: string | null;
  sourceName: string;
  saved: boolean; // Notion에 저장했는지
};

export type NewsPage = {
  items: NewsItem[];
  page: number; // 범위를 벗어난 요청은 1..totalPages로 보정된 값
  totalPages: number;
  total: number; // 조건에 맞는 전체 기사 수
};

// 번역·분류 전 기사는 원문 제목으로 보여주고 카테고리·요약은 비어 있을 수 있다.
// 최신 발행일 순. 발행일이 없는 기사는 뒤로 보내고 수집 시각으로 정렬한다.
export async function getNews(
  categoryId?: number,
  requestedPage = 1,
  keyword = "",
): Promise<NewsPage> {
  const where = and(
    categoryId ? eq(articles.categoryId, categoryId) : undefined,
    keyword ? matchesKeyword(keyword) : undefined,
  );

  const [{ total }] = await db.select({ total: count() }).from(articles).where(where);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(Math.max(1, requestedPage), totalPages);

  const items = await db
    .select({
      id: articles.id,
      titleKo: sql<string>`coalesce(${articles.titleKo}, ${articles.titleOrig})`,
      summaryKo: articles.summaryKo,
      url: articles.url,
      publishedAt: articles.publishedAt,
      categoryId: articles.categoryId,
      categoryName: categories.name,
      sourceName: sources.name,
      saved: sql<boolean>`${notionSaves.id} is not null`,
    })
    .from(articles)
    .leftJoin(categories, eq(articles.categoryId, categories.id))
    .innerJoin(sources, eq(articles.sourceId, sources.id))
    .leftJoin(notionSaves, eq(notionSaves.articleId, articles.id))
    .where(where)
    // id를 마지막 정렬 키로 두어 발행일이 같아도 페이지 간 순서가 흔들리지 않게 한다.
    .orderBy(
      sql`${articles.publishedAt} desc nulls last`,
      desc(articles.fetchedAt),
      desc(articles.id),
    )
    .limit(PAGE_SIZE)
    .offset((page - 1) * PAGE_SIZE);

  return { items, page, totalPages, total };
}

// 한국어 제목·원문 제목·요약 중 하나에 검색어가 들어 있는 기사 (대소문자 무시).
function matchesKeyword(keyword: string) {
  // %, _, \는 LIKE의 특수문자라 글자 그대로 찾도록 이스케이프한다.
  const pattern = `%${keyword.replace(/[\\%_]/g, "\\$&")}%`;
  return or(
    ilike(articles.titleKo, pattern),
    ilike(articles.titleOrig, pattern),
    ilike(articles.summaryKo, pattern),
  );
}

// 카테고리·검색어와 무관한 수집 기사 전체 수.
export async function getNewsCount(): Promise<number> {
  const [{ total }] = await db.select({ total: count() }).from(articles);
  return total;
}

export async function getCategories() {
  return db
    .select({ id: categories.id, name: categories.name })
    .from(categories)
    .orderBy(categories.isSystem, categories.id); // '기타'는 맨 뒤
}
