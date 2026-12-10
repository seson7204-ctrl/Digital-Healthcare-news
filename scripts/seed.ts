import { config } from "dotenv";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { categories, sources } from "../src/db/schema";

config({ path: ".env.local" });
if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL이 없습니다.");

const db = drizzle(neon(process.env.DATABASE_URL), { casing: "snake_case" });

// PubMed 검색식. 바꾸면 이미 저장된 소스 행의 feed_url도 함께 고쳐야 한다 (시드는 기존 행을 두고 간다).
// 'sensor'는 wearable·bio·health가 함께 나올 때만 잡는다.
const PUBMED_TERM =
  '"digital health"[tiab] OR "mobile health"[tiab] OR "bio signal"[tiab] OR "biosignal"[tiab] OR "biosignals"[tiab] OR "wearable"[tiab] OR "wearables"[tiab] OR (("sensor"[tiab] OR "sensors"[tiab]) AND ("wearable"[tiab] OR "wearables"[tiab] OR "health"[tiab] OR "bio"[tiab] OR "biomedical"[tiab] OR "biosignal"[tiab] OR "biosignals"[tiab]))';

async function main() {
  // 이미 있는 행(name 유니크)은 건드리지 않는다. 여러 번 실행해도 안전하다.
  await db
    .insert(sources)
    .values([
      { name: "Rock Health", feedUrl: "https://rockhealth.com/feed/" },
      { name: "CB Insights", feedUrl: "https://www.cbinsights.com/research/feed/" },
      { name: "전자신문 바이오", feedUrl: "http://rss.etnews.com/20042.xml" },
      { name: "전자신문 AI", feedUrl: "http://rss.etnews.com/04046.xml" },
      { name: "청년의사", feedUrl: "https://www.docdocdoc.co.kr/rss/allArticle.xml" },
      { name: "라포르시안", feedUrl: "https://www.rapportian.com/rss/allArticle.xml" },
      { name: "의협신문", feedUrl: "https://www.doctorsnews.co.kr/rss/allArticle.xml" },
      { name: "히트뉴스", feedUrl: "https://www.hitnews.co.kr/rss/allArticle.xml" },
      { name: "팜뉴스", feedUrl: "https://www.pharmnews.com/rss/allArticle.xml" },
      { name: "지디넷코리아", feedUrl: "https://feeds.feedburner.com/zdkorea" },
      { name: "바이라인네트워크", feedUrl: "https://byline.network/feed/" },
      { name: "연합뉴스", feedUrl: "https://www.yna.co.kr/rss/news.xml" },
      { name: "메디칼트리뷴", feedUrl: "https://www.medical-tribune.co.kr/rss/allArticle.xml" },
      { name: "의학신문", feedUrl: "https://www.bosa.co.kr/rss/allArticle.xml" },
      { name: "MedTech Dive", feedUrl: "https://www.medtechdive.com/feeds/news/" },
      { name: "MedCity News", feedUrl: "https://medcitynews.com/feed/" },
      { name: "Fierce Healthcare", feedUrl: "https://www.fiercehealthcare.com/rss/xml" },
      { name: "News-Medical", feedUrl: "https://www.news-medical.net/syndication.axd?format=atom" },
      {
        name: "NHS England 기술 블로그",
        feedUrl: "https://digital.nhs.uk/feed/tech-talk-feed.xml",
      },
      {
        name: "NHS England 디지털 전환",
        feedUrl: "https://digital.nhs.uk/feed/transformation-blog-feed.xml",
      },
      { name: "npj Digital Medicine", feedUrl: "https://www.nature.com/npjdigitalmed.rss" },
      { name: "JMIR", feedUrl: "https://www.jmir.org/feed/atom" },
      {
        name: "Lancet Digital Health",
        feedUrl: "https://www.thelancet.com/rssfeed/landig_online.xml",
      },
      { name: "Cochrane", feedUrl: "https://www.cochrane.org/evidence/rss" },
      {
        name: "PubMed",
        feedUrl: `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&retmode=json&retmax=10&datetype=edat&reldate=10&tool=healthcare-news-reader&term=${encodeURIComponent(PUBMED_TERM)}`,
      },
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
