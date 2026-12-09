import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { articles, categories, sources } from "@/db/schema";

export type NewsItem = {
  id: number;
  titleKo: string;
  summaryKo: string;
  url: string;
  publishedAt: Date | null;
  categoryId: number;
  categoryName: string;
  sourceName: string;
};

// 최신 발행일 순. 발행일이 없는 기사는 뒤로 보내고 수집 시각으로 정렬한다.
export async function getNews(categoryId?: number): Promise<NewsItem[]> {
  return db
    .select({
      id: articles.id,
      titleKo: articles.titleKo,
      summaryKo: articles.summaryKo,
      url: articles.url,
      publishedAt: articles.publishedAt,
      categoryId: articles.categoryId,
      categoryName: categories.name,
      sourceName: sources.name,
    })
    .from(articles)
    .innerJoin(categories, eq(articles.categoryId, categories.id))
    .innerJoin(sources, eq(articles.sourceId, sources.id))
    .where(categoryId ? eq(articles.categoryId, categoryId) : undefined)
    .orderBy(sql`${articles.publishedAt} desc nulls last`, desc(articles.fetchedAt));
}

export async function getCategories() {
  return db
    .select({ id: categories.id, name: categories.name })
    .from(categories)
    .orderBy(categories.isSystem, categories.id); // '기타'는 맨 뒤
}
