import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL 환경변수가 설정되지 않았습니다. .env.local을 확인하세요.");
}

// Neon HTTP 드라이버: 요청마다 연결을 맺지 않는 stateless 방식이라
// 서버리스 환경과 Next.js 개발 서버의 핫 리로드에서도 연결 누수가 없다.
const sql = neon(process.env.DATABASE_URL);

// casing은 drizzle.config.ts와 같아야 한다.
export const db = drizzle(sql, { schema, casing: "snake_case" });
