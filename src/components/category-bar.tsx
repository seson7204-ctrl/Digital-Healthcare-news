import Link from "next/link";
import { dashboardHref } from "@/lib/dashboard-href";

type Props = {
  categories: { id: number; name: string }[];
  selectedId?: number;
  keyword?: string;
};

const chip =
  "rounded-full border px-3.5 py-1.5 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600";
const idle =
  "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800";
const active =
  "border-teal-600 bg-teal-600 text-white hover:bg-teal-700 dark:border-teal-500 dark:bg-teal-500";

export function CategoryBar({ categories, selectedId, keyword }: Props) {
  return (
    <nav aria-label="카테고리" className="flex flex-wrap items-center gap-2">
      <Link
        href={dashboardHref({ keyword })}
        aria-current={selectedId === undefined ? "page" : undefined}
        className={`${chip} ${selectedId === undefined ? active : idle}`}
      >
        전체
      </Link>
      {categories.map((c) => (
        <Link
          key={c.id}
          href={dashboardHref({ categoryId: c.id, keyword })}
          aria-current={selectedId === c.id ? "page" : undefined}
          className={`${chip} ${selectedId === c.id ? active : idle}`}
        >
          {c.name}
        </Link>
      ))}
      {/* 카테고리 추가는 4단계(카테고리 CRUD)에서 동작을 연결한다. */}
      <button
        type="button"
        disabled
        aria-label="카테고리 추가"
        title="카테고리 관리 단계에서 추가됩니다"
        className="inline-flex items-center gap-1 rounded-full border border-dashed border-slate-300 px-3.5 py-1.5 text-sm text-slate-500 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700"
      >
        <span aria-hidden>＋</span> 카테고리 추가
      </button>
    </nav>
  );
}
