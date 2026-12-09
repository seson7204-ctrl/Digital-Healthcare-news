import { UserButton } from "@clerk/nextjs";
import { Suspense } from "react";
import { FetchNewsButton } from "@/components/fetch-news-button";
import { CategoryBar } from "@/components/category-bar";
import { Pagination } from "@/components/pagination";
import { NewsCard } from "@/components/news-card";
import { getCategories, getNews } from "@/lib/news";

export const metadata = { title: "대시보드 · Digital Healthcare news" };

export default function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  return (
    <>
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/80 backdrop-blur dark:border-slate-800 dark:bg-slate-950/80">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Digital Healthcare news
          </h1>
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

async function NewsSection({ searchParams }: Pick<PageProps<"/dashboard">, "searchParams">) {
  const { category, page } = await searchParams;
  const selectedId = toInt(category);
  const requestedPage = toInt(page) ?? 1;

  const [categories, { items, page: currentPage, totalPages }] = await Promise.all([
    getCategories(),
    getNews(selectedId, requestedPage),
  ]);

  return (
    <>
      <CategoryBar categories={categories} selectedId={selectedId} />
      {items.length === 0 ? (
        <p className="py-20 text-center text-slate-500 dark:text-slate-400">
          {selectedId === undefined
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
      <Pagination page={currentPage} totalPages={totalPages} categoryId={selectedId} />
    </>
  );
}

// 쿼리 값(string | string[] | undefined)에서 정수만 꺼낸다.
function toInt(value: string | string[] | undefined): number | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  const n = raw ? Number(raw) : NaN;
  return Number.isInteger(n) ? n : undefined;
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
