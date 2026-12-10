import Form from "next/form";
import Link from "next/link";
import { dashboardHref } from "@/lib/dashboard-href";

type Props = {
  keyword: string;
  categoryId?: number;
};

// GET 폼이라 '검색' 클릭과 Enter 모두 /dashboard?q=…로 이동한다. 페이지는 1로 돌아간다.
export function SearchForm({ keyword, categoryId }: Props) {
  return (
    // 카테고리 줄의 오른쪽 끝에 둔다. 자리가 모자라 다음 줄로 내려가도 ml-auto로 오른쪽에 붙는다.
    <Form action="/dashboard" role="search" className="ml-auto flex w-full items-center gap-2 sm:w-auto">
      {categoryId !== undefined && <input type="hidden" name="category" value={categoryId} />}
      <input
        // 주소의 검색어가 바뀌면(검색 해제·뒤로 가기) 입력창도 새 값으로 다시 그린다.
        key={keyword}
        type="search"
        name="q"
        defaultValue={keyword}
        maxLength={100}
        aria-label="뉴스 검색어"
        placeholder="제목·요약에서 검색"
        className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/30 sm:w-56 sm:flex-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
      />
      <button
        type="submit"
        className="inline-flex shrink-0 items-center justify-center rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 dark:bg-teal-500 dark:hover:bg-teal-400"
      >
        검색
      </button>
      {keyword && (
        <Link
          href={dashboardHref({ categoryId })}
          className="shrink-0 px-2 py-2 text-sm font-medium text-teal-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 dark:text-teal-400"
        >
          검색 해제
        </Link>
      )}
    </Form>
  );
}
