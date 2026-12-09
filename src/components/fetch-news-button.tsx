"use client";

import { useState, useTransition } from "react";
import { fetchNews } from "@/app/actions/fetch-news";
import type { IngestResult } from "@/lib/rss/ingest";

export function FetchNewsButton() {
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<IngestResult | null>(null);
  const [error, setError] = useState(false);

  function run() {
    setError(false);
    startTransition(async () => {
      try {
        setResult(await fetchNews());
      } catch {
        setResult(null);
        setError(true);
      }
    });
  }

  const partial =
    result && (result.failed.length > 0 || result.translateFailed > 0 || result.translateAborted);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div role="status" className="min-h-9 flex-1 text-sm">
        {error ? (
          <p className="rounded-lg bg-red-50 px-4 py-2.5 text-red-700 dark:bg-red-950 dark:text-red-300">
            뉴스를 가져오지 못했습니다. 잠시 후 다시 시도해 주세요.
          </p>
        ) : result ? (
          <p
            className={`rounded-lg px-4 py-2.5 ${
              partial
                ? "bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-200"
                : "bg-teal-50 text-teal-800 dark:bg-teal-950 dark:text-teal-200"
            }`}
          >
            {result.added > 0
              ? `새 기사 ${result.added}건을 가져왔습니다.`
              : "새 기사가 없습니다."}
            {result.translated > 0 && ` 한국어 번역·분류 ${result.translated}건 완료.`}
            {(result.translateFailed > 0 || result.translateAborted) &&
              ` 번역에 실패한 기사는 원문으로 표시되며 다음에 다시 시도합니다.`}
            {result.failed.length > 0 &&
              ` 실패한 소스: ${result.failed.map((f) => `${f.source}(${f.reason})`).join(", ")}`}
          </p>
        ) : null}
      </div>
      <button
        type="button"
        onClick={run}
        disabled={pending}
        className="inline-flex items-center justify-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-teal-500 dark:hover:bg-teal-400"
      >
        {pending && (
          <span
            aria-hidden
            className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
          />
        )}
        {pending ? "가져오는 중…" : "뉴스 가져오기"}
      </button>
    </div>
  );
}
