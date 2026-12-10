import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

// 로그인 화면은 "/" 한 곳(모달)이다. 미로그인 상태에서는 "/"만 열리고,
// 다른 페이지는 "/"로 보내며 API는 401을 반환한다.
export default clerkMiddleware(async (auth, req) => {
  const { isAuthenticated } = await auth();
  const { pathname } = req.nextUrl;
  if (isAuthenticated) {
    // 뉴스 목록은 /dashboard에 있으므로 로그인한 상태의 첫 화면은 그쪽으로 보낸다.
    if (pathname === "/") return NextResponse.redirect(new URL("/dashboard", req.url));
    return;
  }

  if (pathname === "/") return;

  if (pathname.startsWith("/api") || pathname.startsWith("/trpc")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.redirect(new URL("/", req.url));
});

export const config = {
  matcher: [
    // Next.js 내부 파일과 정적 파일은 제외
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
