import type { FeedItem } from "./fetch-feed";

// 종합·IT 전반 피드. 이 피드들은 헬스케어 관련 기사만 저장한다.
const GENERAL_FEED_URLS = new Set([
  "http://rss.etnews.com/04046.xml", // 전자신문 AI
  "https://feeds.feedburner.com/zdkorea", // 지디넷코리아
  "https://byline.network/feed/", // 바이라인네트워크
  "https://www.yna.co.kr/rss/news.xml", // 연합뉴스
]);

// '센서'는 단독으로 넣지 않는다. 웨어러블·바이오·헬스가 함께 나오면 그 말로 통과한다.
// '의사'(의사결정), '제약'(제약이 있다), '암'(암호)처럼 다른 뜻이 흔한 말은 그대로 넣지 않는다.
const HEALTHCARE_PATTERN =
  /헬스|의료|의학|의약|의대|의협|전공의|병원|환자|진료|질환|질병|치료|임상|신약|백신|간호|약국|건강|수술|바이오(?!연료|가스|매스|디젤|에탄올|인식)|제약(?:사|업|산업|\s?[·ㆍ]?\s?바이오)|항암|암\s?(?:환자|진단|검진)|체외진단|진단키트|웨어러블|생체\s?신호|식약처|복지부|건보|health|medical|medtech|wearable|bio[\s-]?signal|\bFDA\b/i;

// 부고는 빈소의 병원 이름 때문에 걸리므로 제외한다.
const OBITUARY_PATTERN = /^\[(?:부고|부음)\]|부친상|모친상|빙부상|빙모상/;

// 제목이나 RSS 요약에 헬스케어 키워드가 있으면 통과. 전문 피드는 모두 통과시킨다.
export function filterHealthcare(feedUrl: string, items: FeedItem[]): FeedItem[] {
  if (!GENERAL_FEED_URLS.has(feedUrl)) return items;
  return items.filter(
    (i) =>
      !OBITUARY_PATTERN.test(i.titleOrig) &&
      HEALTHCARE_PATTERN.test(`${i.titleOrig} ${i.summary ?? ""}`),
  );
}
