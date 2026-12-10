// PubMed는 RSS 대신 NCBI의 공식 API(E-utilities)를 쓴다.
// sources.feedUrl에 esearch 주소(검색식 포함)를 넣으면 efetch로 논문 정보를 받아 온다.
export const PUBMED_SEARCH_PREFIX = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi";

export function pubmedFetchUrl(searchJson: string): string | null {
  const ids: string[] = JSON.parse(searchJson).esearchresult.idlist;
  if (ids.length === 0) return null;
  return `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?db=pubmed&rettype=medline&retmode=text&tool=healthcare-news-reader&id=${ids.join(",")}`;
}

// MEDLINE 텍스트 형식: 'TAG - 값'이며 이어지는 줄은 공백 6칸으로 시작한다. 논문 사이는 빈 줄.
export function parseMedline(text: string) {
  return text
    .replace(/\r/g, "")
    .replace(/\n {6}/g, " ")
    .split(/\n\n+/)
    .flatMap((record) => {
      const field = (tag: string) =>
        record.match(new RegExp(`^${tag.padEnd(4)}- (.*)$`, "m"))?.[1].trim() ?? "";
      const id = field("PMID");
      const title = field("TI");
      if (!id || !title) return [];
      // PubMed 등록일. 예: 2026/12/09 18:00 (갓 등록된 논문은 EDAT 없이 CRDT만 있다)
      const added = (field("EDAT") || field("CRDT")).match(/^(\d{4})\/(\d{2})\/(\d{2})/);
      return [
        {
          url: `https://pubmed.ncbi.nlm.nih.gov/${id}`,
          title,
          abstract: field("AB"),
          publishedAt: added ? new Date(`${added[1]}-${added[2]}-${added[3]}T00:00:00Z`) : null,
          author: field("FAU") || null,
        },
      ];
    });
}
