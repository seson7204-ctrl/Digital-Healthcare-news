import "server-only";
import Anthropic from "@anthropic-ai/sdk";

// 서버 전용. ANTHROPIC_API_KEY를 환경변수에서 읽는다(클라이언트에 노출하지 않는다).
export const anthropic = new Anthropic();

// 번역·요약·분류는 단순 작업이라 경량 모델을 쓴다.
export const MODEL = "claude-haiku-5-5";
