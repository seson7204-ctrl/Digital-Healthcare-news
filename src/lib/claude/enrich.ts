import "server-only";
import type { Category } from "@/db/schema";
import { anthropic, MODEL } from "./client";
import {
  buildOutputSchema,
  buildUserPrompt,
  SYSTEM_PROMPT,
  type EnrichInput,
} from "./prompt";

export type EnrichResult = {
  titleKo: string;
  summaryKo: string;
  categoryId: number;
};

const CONCURRENCY = 4;

// 기사 1건을 번역·요약·분류한다. 실패하면 던진다(호출하는 쪽에서 기사 단위로 처리).
export async function enrichArticle(
  input: EnrichInput,
  categories: Category[],
): Promise<EnrichResult> {
  const fallback = categories.find((c) => c.isSystem);
  if (!fallback) throw new Error("'기타' 카테고리가 없습니다");

  const res = await anthropic.messages.create({
    model: MODEL,
    max_tokens: 1000,
    system: SYSTEM_PROMPT,
    output_config: {
      effort: "low",
      format: { type: "json_schema", schema: buildOutputSchema(categories) },
    },
    messages: [{ role: "user", content: buildUserPrompt(input, categories) }],
  });

  if (res.stop_reason !== "end_turn") throw new Error(`응답 중단: ${res.stop_reason}`);
  const text = res.content.find((b) => b.type === "text");
  if (!text || text.type !== "text") throw new Error("텍스트 응답 없음");

  const parsed = JSON.parse(text.text) as {
    titleKo?: unknown;
    summaryKo?: unknown;
    category?: unknown;
  };
  if (
    typeof parsed.titleKo !== "string" ||
    typeof parsed.summaryKo !== "string" ||
    !parsed.titleKo.trim() ||
    !parsed.summaryKo.trim()
  ) {
    throw new Error("응답 형식 오류");
  }
  const matched = categories.find((c) => c.name === parsed.category);
  return {
    titleKo: parsed.titleKo.trim(),
    summaryKo: parsed.summaryKo.trim(),
    categoryId: (matched ?? fallback).id,
  };
}

// 동시 호출 수를 제한해 여러 기사를 처리한다. 결과는 입력 순서와 같다.
export async function enrichArticles(
  inputs: EnrichInput[],
  categories: Category[],
): Promise<PromiseSettledResult<EnrichResult>[]> {
  const results: PromiseSettledResult<EnrichResult>[] = new Array(inputs.length);
  let next = 0;
  async function worker() {
    while (next < inputs.length) {
      const i = next++;
      try {
        results[i] = { status: "fulfilled", value: await enrichArticle(inputs[i], categories) };
      } catch (reason) {
        results[i] = { status: "rejected", reason };
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, inputs.length) }, worker));
  return results;
}
