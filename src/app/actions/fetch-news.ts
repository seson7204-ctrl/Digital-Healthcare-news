"use server";

import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { ingestFeeds, type IngestResult } from "@/lib/rss/ingest";

export async function fetchNews(): Promise<IngestResult> {
  // proxy.ts와 별개로 액션 자체도 로그인을 확인한다 (렌더 단계 보호만으로는 직접 호출을 막지 못한다).
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  const result = await ingestFeeds();
  if (result.added > 0 || result.translated > 0) revalidatePath("/dashboard");
  return result;
}
