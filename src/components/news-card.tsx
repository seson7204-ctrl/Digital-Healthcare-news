"use client";

import { useState } from "react";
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
        {/* Notion 저장은 5단계(Notion 연동)에서 구현한다. */}
        <button
          type="button"
          disabled
          title="Notion 연동 후 사용할 수 있습니다"
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          Notion 저장
        </button>
      </div>
    </article>
  );
}
