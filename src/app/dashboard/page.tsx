import { UserButton } from "@clerk/nextjs";
import { io } from "next/cache";
import { Suspense } from "react";
import { FetchNewsButton } from "@/components/fetch-news-button";
import { CategoryBar } from "@/components/category-bar";
import { Pagination } from "@/components/pagination";
import { NewsCard } from "@/components/news-card";
import { SearchForm } from "@/components/search-form";
import { getCategories, getNews, getNewsCount } from "@/lib/news";

export const metadata = { title: "대시보드 · Digital Healthcare news" };

export default function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  return (
    <>
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/80 backdrop-blur dark:border-slate-800 dark:bg-slate-950/80">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* 좁은 화면에서는 배지를 앱 이름 아래에 둔다. */}
          <div className="flex flex-col items-start sm:flex-row sm:items-center sm:gap-3">
            <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              Digital Healthcare news
            </h1>
            <Suspense fallback={null}>
              <NewsCountBadge />
            </Suspense>
          </div>
          <Suspense fallback={null}>
            <UserButton />
          </Suspense>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <FetchNewsButton />
        <Suspense fallback={<NewsSkeleton />}>
          <NewsSection searchParams={searchParams} />
        </Suspense>
      </main>
    </>
  );
}

async function NewsCountBadge() {
  await io(); // 빌드 시점의 개수가 정적 셸에 박히지 않게 요청 때 조회한다.
  const total = await getNewsCount();

  return (
    <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-medium whitespace-nowrap text-teal-700 dark:bg-teal-950 dark:text-teal-300">
      총 {total.toLocaleString("ko-KR")}개의 뉴스
    </span>
  );
}

async function NewsSection({ searchParams }: Pick<PageProps<"/dashboard">, "searchParams">) {
  const { category, page, q } = await searchParams;
  const selectedId = toInt(category);
  const requestedPage = toInt(page) ?? 1;
  const keyword = toKeyword(q);

  const [categories, { items, page: currentPage, totalPages, total }] = await Promise.all([
    getCategories(),
    getNews(selectedId, requestedPage, keyword),
  ]);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <CategoryBar categories={categories} selectedId={selectedId} keyword={keyword} />
        <SearchForm keyword={keyword} categoryId={selectedId} />
      </div>
      {keyword && (
        <p role="status" className="text-sm text-slate-500 dark:text-slate-400">
          &lsquo;{keyword}&rsquo; 검색 결과 {total}건
        </p>
      )}
      {items.length === 0 ? (
        <p className="py-20 text-center text-slate-500 dark:text-slate-400">
          {keyword
            ? "검색어에 맞는 기사가 없습니다."
            : selectedId === undefined
              ? "아직 기사가 없습니다. 상단의 '뉴스 가져오기'를 눌러 보세요."
              : "이 카테고리에는 기사가 없습니다."}
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <NewsCard key={item.id} item={item} />
          ))}
        </div>
      )}
      <Pagination
        page={currentPage}
        totalPages={totalPages}
        categoryId={selectedId}
        keyword={keyword}
      />
    </>
  );
}

// 쿼리 값(string | string[] | undefined)에서 정수만 꺼낸다.
function toInt(value: string | string[] | undefined): number | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  const n = raw ? Number(raw) : NaN;
  return Number.isInteger(n) ? n : undefined;
}

function toKeyword(value: string | string[] | undefined): string {
  const raw = Array.isArray(value) ? value[0] : value;
  return (raw ?? "").trim().slice(0, 100);
}

function NewsSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-hidden>
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="h-48 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
      ))}
    </div>
  );
}
