import { config } from "dotenv";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { categories, sources } from "../src/db/schema";

config({ path: ".env.local" });
if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL이 없습니다.");

const db = drizzle(neon(process.env.DATABASE_URL), { casing: "snake_case" });

async function main() {
  // 이미 있는 행(name 유니크)은 건드리지 않는다. 여러 번 실행해도 안전하다.
  await db
    .insert(sources)
    .values([
      { name: "Rock Health", feedUrl: "https://rockhealth.com/feed/" },
      { name: "CB Insights", feedUrl: "https://www.cbinsights.com/research/feed/" },
    ])
    .onConflictDoNothing();

  await db
    .insert(categories)
    .values([
      { name: "투자·펀딩", description: "스타트업 투자 유치, 펀딩 라운드, M&A, 투자 동향" },
      { name: "AI·디지털 도구", description: "AI, 소프트웨어, 디지털 헬스 제품·서비스·기술" },
      { name: "정책·규제", description: "정부 정책, 규제, 보험·급여, 법률 변화" },
      { name: "시장 분석", description: "시장 규모, 산업 트렌드, 리서치 리포트, 통계" },
      { name: "기타", description: "위 카테고리에 해당하지 않는 기사", isSystem: true },
    ])
    .onConflictDoNothing();

  console.log("시드 완료");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
