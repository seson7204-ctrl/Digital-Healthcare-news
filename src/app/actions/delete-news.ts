"use server";

import { auth } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { articles } from "@/db/schema";

export type DeleteResult = { ok: true } | { ok: false; message: string };

// notion_saves 기록은 FK cascade로 함께 지워진다. Notion에 만든 페이지는 그대로 남는다.
export async function deleteNews(articleId: number): Promise<DeleteResult> {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");
  if (!Number.isInteger(articleId)) return { ok: false, message: "잘못된 요청입니다." };

  try {
    // 이미 지워진 기사여도 성공으로 보고 화면을 갱신한다.
    await db.delete(articles).where(eq(articles.id, articleId));
  } catch (error) {
    console.error("뉴스 삭제 실패", error);
    return { ok: false, message: "삭제에 실패했습니다. 잠시 후 다시 시도해 주세요." };
  }

  revalidatePath("/dashboard");
  return { ok: true };
}
