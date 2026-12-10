type Query = {
  categoryId?: number;
  keyword?: string;
  page?: number;
};

// 카테고리·검색어·페이지를 유지한 대시보드 주소를 만든다.
export function dashboardHref({ categoryId, keyword, page = 1 }: Query): string {
  const params = new URLSearchParams();
  if (categoryId !== undefined) params.set("category", String(categoryId));
  if (keyword) params.set("q", keyword);
  if (page > 1) params.set("page", String(page));
  const qs = params.toString();
  return qs ? `/dashboard?${qs}` : "/dashboard";
}
