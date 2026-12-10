import type { Category } from "@/db/schema";

export type EnrichInput = {
  titleOrig: string;
  // RSS 원문 요약(없을 수 있다).
  summary: string | null;
};

export const SYSTEM_PROMPT = `당신은 국내외 디지털 헬스케어 뉴스를 한국어로 정리하는 편집자입니다.
기사의 제목(영문 또는 한국어)과 RSS 요약이 주어지면 다음을 수행합니다.
1. titleKo: 영문 제목은 자연스러운 한국어로 번역합니다. 한국어 제목은 바꾸지 않고 그대로 씁니다.
2. summaryKo: 요약을 한국어 2~3문장으로 정리합니다. 주어진 내용에 없는 사실은 추가하지 않습니다. 요약이 없으면 제목에서 알 수 있는 내용만 한 문장으로 씁니다.
3. category: 아래 카테고리 목록 중 가장 알맞은 하나를 고릅니다. 어디에도 해당하지 않으면 '기타'를 고릅니다.
회사명·제품명 같은 고유명사는 원문 표기를 유지해도 됩니다.`;

export function buildUserPrompt(input: EnrichInput, categories: Category[]): string {
  const list = categories
    .map((c) => `- ${c.name}${c.description ? `: ${c.description}` : ""}`)
    .join("\n");
  return `카테고리 목록:\n${list}\n\n제목: ${input.titleOrig}\n요약: ${input.summary ?? "(없음)"}`;
}

// category를 현재 등록된 카테고리 이름으로 제한한다.
export function buildOutputSchema(categories: Category[]) {
  return {
    type: "object",
    properties: {
      titleKo: { type: "string" },
      summaryKo: { type: "string" },
      category: { type: "string", enum: categories.map((c) => c.name) },
    },
    required: ["titleKo", "summaryKo", "category"],
    additionalProperties: false,
  } as const;
}
