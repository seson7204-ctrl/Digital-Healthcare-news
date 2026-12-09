import { Show, UserButton } from "@clerk/nextjs";
import { Suspense } from "react";
import { SignInGate } from "@/components/sign-in-gate";

export default function Home() {
  // 세션은 요청 시점에 읽으므로 Suspense 경계 안에서 렌더링한다 (Cache Components).
  return (
    <Suspense fallback={null}>
      <Show when="signed-out">
        <SignInGate />
      </Show>
      <Show when="signed-in">
        <header className="flex items-center justify-between border-b border-zinc-200 px-6 py-3 dark:border-zinc-800">
          <h1 className="text-lg font-semibold">Digital Healthcare News</h1>
          <UserButton />
        </header>
      </Show>
    </Suspense>
  );
}
