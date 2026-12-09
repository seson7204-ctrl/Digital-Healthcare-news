import Link from "next/link";

type Props = {
  page: number;
  totalPages: number;
  categoryId?: number;
};

const base =
  "inline-flex h-9 min-w-9 items-center justify-center rounded-lg border px-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600";
const idle =
  "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800";
const active =
  "border-teal-600 bg-teal-600 text-white dark:border-teal-500 dark:bg-teal-500";
const disabled =
  "cursor-not-allowed border-slate-200 bg-white text-slate-400 opacity-50 dark:border-slate-800 dark:bg-slate-900";

// 항상 첫·마지막 페이지를 보이고, 현재 페이지 앞뒤 2개씩을 보인다.
// 보이는 번호끼리 이어지지 않는 자리에만 "…"를 둔다. (예: 1 … 48 49 [50] 51 52 … 100)
const SIBLINGS = 2;

function pageList(page: number, total: number): (number | "gap")[] {
  const keep = new Set([1, total]);
  for (let n = page - SIBLINGS; n <= page + SIBLINGS; n++) keep.add(n);
  const nums = [...keep].filter((n) => n >= 1 && n <= total).sort((a, b) => a - b);
  const out: (number | "gap")[] = [];
  nums.forEach((n, i) => {
    if (i > 0 && n - nums[i - 1] > 1) out.push("gap");
    out.push(n);
  });
  return out;
}

export function Pagination({ page, totalPages, categoryId }: Props) {
  if (totalPages <= 1) return null;

  const href = (p: number) => {
    const params = new URLSearchParams();
    if (categoryId !== undefined) params.set("category", String(categoryId));
    if (p > 1) params.set("page", String(p));
    const qs = params.toString();
    return qs ? `/dashboard?${qs}` : "/dashboard";
  };

  return (
    <nav aria-label="페이지" className="flex flex-wrap items-center justify-center gap-2 pt-2">
      <Step label="처음" ariaLabel="첫 페이지" to={href(1)} enabled={page > 1} />
      <Step label="이전" ariaLabel="이전 페이지" to={href(page - 1)} enabled={page > 1} />

      {pageList(page, totalPages).map((item, i) =>
        item === "gap" ? (
          <span key={`gap-${i}`} aria-hidden className="px-1 text-slate-400">…</span>
        ) : (
          <Link
            key={item}
            href={href(item)}
            aria-current={item === page ? "page" : undefined}
            aria-label={`${item}페이지`}
            className={`${base} ${item === page ? active : idle}`}
          >
            {item}
          </Link>
        ),
      )}

      <Step label="다음" ariaLabel="다음 페이지" to={href(page + 1)} enabled={page < totalPages} />
      <Step label="끝" ariaLabel="마지막 페이지" to={href(totalPages)} enabled={page < totalPages} />
    </nav>
  );
}

// 이동할 수 없을 때는 링크 대신 비활성 버튼으로 그린다.
function Step({
  label,
  ariaLabel,
  to,
  enabled,
}: {
  label: string;
  ariaLabel: string;
  to: string;
  enabled: boolean;
}) {
  if (!enabled) {
    return (
      <button type="button" disabled aria-label={ariaLabel} className={`${base} ${disabled}`}>
        {label}
      </button>
    );
  }
  return (
    <Link href={to} aria-label={ariaLabel} className={`${base} ${idle}`}>
      {label}
    </Link>
  );
}
