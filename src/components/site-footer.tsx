// mt-auto: 내용이 짧은 화면에서도 푸터가 맨 아래에 붙는다 (body가 flex-col).
export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-slate-200 dark:border-slate-800">
      <p className="mx-auto w-full max-w-6xl px-4 py-6 text-center text-xs break-keep text-slate-500 sm:px-6 lg:px-8 dark:text-slate-400">
        Copyright 2026 Digital Healthcare news수집기. Powered by Claude.
      </p>
    </footer>
  );
}
