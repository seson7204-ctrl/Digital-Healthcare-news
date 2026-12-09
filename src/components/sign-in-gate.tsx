"use client";

import { SignInButton, useClerk } from "@clerk/nextjs";
import { useEffect } from "react";

// 미로그인 사용자가 접속하면 로그인 모달을 바로 띄운다.
// 모달을 닫아도 버튼으로 다시 열 수 있다.
export function SignInGate() {
  const { openSignIn } = useClerk();

  useEffect(() => {
    openSignIn();
  }, [openSignIn]);

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 p-8 text-center">
      <h1 className="text-3xl font-semibold tracking-tight">
        Digital Healthcare News
      </h1>
      <p className="text-zinc-600 dark:text-zinc-400">
        로그인이 필요합니다.
      </p>
      <SignInButton mode="modal">
        <button
          type="button"
          className="rounded-full bg-black px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200"
        >
          로그인
        </button>
      </SignInButton>
    </main>
  );
}
