"use server";

import { auth } from "@clerk/nextjs/server";
import { eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { articles, categories, notionSaves, sources } from "@/db/schema";
import { createNotionPage, NotionError } from "@/lib/notion/create-page";

export type SaveResult = { ok: true } | { ok: false; message: string };

export async function saveNews(articleId: number): Promise<SaveResult> {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");
  if (!Number.isInteger(articleId)) return { ok: false, message: "잘못된 요청입니다." };

  const [article] = await db
    .select({
      title: sql<string>`coalesce(${articles.titleKo}, ${articles.titleOrig})`,
      summary: articles.summaryKo,
      url: articles.url,
      category: categories.name,
      sourceName: sources.name,
      publishedAt: articles.publishedAt,
      savedId: notionSaves.id,
    })
    .from(articles)
    .innerJoin(sources, eq(articles.sourceId, sources.id))
    .leftJoin(categories, eq(articles.categoryId, categories.id))
    .leftJoin(notionSaves, eq(notionSaves.articleId, articles.id))
    .where(eq(articles.id, articleId));

  if (!article) return { ok: false, message: "기사를 찾을 수 없습니다." };
  // 이미 저장한 기사는 Notion에 다시 만들지 않는다.
  if (article.savedId !== null) return { ok: true };

  try {
    const notionPageId = await createNotionPage(article);
    await db.insert(notionSaves).values({ articleId, notionPageId }).onConflictDoNothing();
  } catch (error) {
    if (error instanceof NotionError) return { ok: false, message: error.message };
    console.error("뉴스 저장 실패", error);
    return { ok: false, message: "저장에 실패했습니다. 잠시 후 다시 시도해 주세요." };
  }

  revalidatePath("/dashboard");
  return { ok: true };
}
