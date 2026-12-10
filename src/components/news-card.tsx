"use client";

import { useState, useTransition } from "react";
import { deleteNews } from "@/app/actions/delete-news";
import { saveNews } from "@/app/actions/save-news";
import type { NewsItem } from "@/lib/news";

const dateFormat = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function formatDate(date: Date | null) {
  if (!date) return "";
  return dateFormat.format(date).replace(/\.\s/g, ".").replace(/\.$/, "");
}

export function NewsCard({ item }: { item: NewsItem }) {
  const [expanded, setExpanded] = useState(false);
  const [saving, startSaving] = useTransition();
  const [justSaved, setJustSaved] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const saved = item.saved || justSaved;
  const [deleting, startDeleting] = useTransition();
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // 성공하면 목록이 다시 그려지면서 이 카드는 사라진다.
  function remove() {
    setDeleteError(null);
    startDeleting(async () => {
      try {
        const result = await deleteNews(item.id);
        if (!result.ok) setDeleteError(result.message);
      } catch {
        setDeleteError("삭제에 실패했습니다. 잠시 후 다시 시도해 주세요.");
      }
    });
  }

  function save() {
    setSaveError(null);
    startSaving(async () => {
      try {
        const result = await saveNews(item.id);
        if (result.ok) setJustSaved(true);
        else setSaveError(result.message);
      } catch {
        setSaveError("저장에 실패했습니다. 잠시 후 다시 시도해 주세요.");
      }
    });
  }

  const date = formatDate(item.publishedAt);

  return (
    <article
      aria-busy={deleting}
      className={`group flex flex-col rounded-xl border border-slate-200 bg-white p-6 transition duration-200 ease-out hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md motion-reduce:transition-none motion-reduce:hover:translate-y-0 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-teal-800 ${
        deleting ? "opacity-50" : ""
      }`}
    >
      <div className="flex min-h-6 items-center gap-2">
        {item.categoryName && (
          <span className="rounded-full bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-800 dark:bg-teal-950 dark:text-teal-300">
            {item.categoryName}
          </span>
        )}
        <button
          type="button"
          onClick={remove}
          disabled={deleting}
          aria-label={`뉴스 삭제: ${item.titleKo}`}
          title="삭제"
          className="-my-2 -mr-2 ml-auto grid size-9 shrink-0 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-red-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 disabled:cursor-not-allowed dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-red-400"
        >
          <svg viewBox="0 0 16 16" className="size-4" aria-hidden>
            <path
              d="M4 4l8 8M12 4l-8 8"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
        </button>
      </div>

      <h2 className="mt-4 text-lg font-semibold leading-[1.5] tracking-[-0.01em] break-keep wrap-anywhere text-slate-900 dark:text-slate-50">
        {item.titleKo}
      </h2>

      {item.summaryKo && (
        <>
          <p
            className={`mt-3 text-sm leading-7 break-keep wrap-anywhere text-slate-600 dark:text-slate-300 ${
              expanded ? "" : "line-clamp-3"
            }`}
          >
            {item.summaryKo}
          </p>
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            className="mt-1 min-h-9 self-start text-sm font-medium text-teal-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 dark:text-teal-400"
          >
            {expanded ? "접기" : "더 보기"}
          </button>
        </>
      )}

      <div className="mt-auto pt-4">
        <SignalDivider />
        <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <div className="min-w-0">
            <p className="truncate text-[0.8125rem] font-semibold text-slate-800 dark:text-slate-200">
              {item.sourceName}
            </p>
            {date && (
              <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">{date}</p>
            )}
          </div>
          <div className="ml-auto flex shrink-0 items-center gap-1">
            <a
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-9 items-center rounded-lg px-2 text-sm font-medium text-slate-700 hover:text-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 dark:text-slate-200 dark:hover:text-teal-400"
            >
              원문 보기 ↗
            </a>
            <button
              type="button"
              onClick={save}
              disabled={saving || saved}
              className={`min-h-9 rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 dark:border-slate-700 dark:bg-slate-900 ${
                saved
                  ? "text-emerald-700 dark:text-emerald-400"
                  : "text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:text-slate-200 dark:hover:bg-slate-800"
              }`}
            >
              {saved ? "저장됨" : saving ? "저장 중…" : "뉴스 저장"}
            </button>
          </div>
        </div>
      </div>
      {saveError && (
        <p role="alert" className="mt-2 text-xs text-red-600 dark:text-red-400">
          {saveError}
        </p>
      )}
      {deleteError && (
        <p role="alert" className="mt-2 text-xs text-red-600 dark:text-red-400">
          {deleteError}
        </p>
      )}
    </article>
  );
}

// 생체신호 파형 모양의 구분선. 카드에 hover하거나 안에서 키보드 포커스를 옮기면
// teal 파형이 왼쪽에서 오른쪽으로 그어진다.
function SignalDivider() {
  return (
    <div className="relative h-3" aria-hidden>
      <SignalTrace className="text-slate-200 dark:text-slate-800" />
      <SignalTrace className="text-teal-600 transition-[clip-path] duration-500 ease-out [clip-path:inset(0_100%_0_0)] group-hover:[clip-path:inset(0)] group-has-focus-visible:[clip-path:inset(0)] motion-reduce:transition-none dark:text-teal-400" />
    </div>
  );
}

function SignalTrace({ className }: { className: string }) {
  return (
    <div className={`absolute inset-0 flex items-center ${className}`}>
      <span className="h-px flex-1 bg-current" />
      <svg viewBox="0 0 48 12" className="h-3 w-12 shrink-0" fill="none">
        <path d="M0 6H14L18 2L24 11L29 4L32 6H48" stroke="currentColor" strokeLinejoin="round" />
      </svg>
      <span className="h-px w-6 bg-current" />
    </div>
  );
}
