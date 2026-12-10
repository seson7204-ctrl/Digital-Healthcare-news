"use client";

import { useState, useTransition } from "react";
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

  const meta = [item.sourceName, formatDate(item.publishedAt)].filter(Boolean).join(" · ");

  return (
    <article className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 transition-shadow hover:shadow-md dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center justify-between gap-2">
        {item.categoryName ? (
          <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-medium text-teal-700 dark:bg-teal-950 dark:text-teal-300">
            {item.categoryName}
          </span>
        ) : (
          <span />
        )}
        <span className="text-xs text-slate-500 dark:text-slate-400">{meta}</span>
      </div>

      <h2 className="mt-3 break-keep text-lg font-semibold leading-snug text-slate-900 dark:text-slate-100">
        {item.titleKo}
      </h2>

      {item.summaryKo && (
        <>
          <p
            className={`mt-2 break-keep text-sm leading-relaxed text-slate-600 dark:text-slate-300 ${
              expanded ? "" : "line-clamp-3"
            }`}
          >
            {item.summaryKo}
          </p>
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            className="mt-1 self-start text-sm font-medium text-teal-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 dark:text-teal-400"
          >
            {expanded ? "접기" : "더 보기"}
          </button>
        </>
      )}

      <div className="mt-auto flex items-center justify-between pt-4">
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm font-medium text-slate-700 hover:text-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 dark:text-slate-200 dark:hover:text-teal-400"
        >
          원문 보기 ↗
        </a>
        <button
          type="button"
          onClick={save}
          disabled={saving || saved}
          className={`rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 dark:border-slate-700 dark:bg-slate-900 ${
            saved
              ? "text-emerald-600 dark:text-emerald-400"
              : "text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:text-slate-200 dark:hover:bg-slate-800"
          }`}
        >
          {saved ? "저장됨" : saving ? "저장 중…" : "뉴스 저장"}
        </button>
      </div>
      {saveError && (
        <p role="alert" className="mt-2 text-xs text-red-600 dark:text-red-400">
          {saveError}
        </p>
      )}
    </article>
  );
}
