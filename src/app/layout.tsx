import { ClerkProvider } from "@clerk/nextjs";
import type { Metadata } from "next";
import { Geist_Mono, IBM_Plex_Sans_KR } from "next/font/google";
import { SiteFooter } from "@/components/site-footer";
import "./globals.css";

// 한글과 영문을 한 글꼴로 보여준다. 한글 조각은 unicode-range에 따라 필요한 것만 내려받는다.
const plexSansKr = IBM_Plex_Sans_KR({
  variable: "--font-plex-sans-kr",
  weight: ["400", "500", "600"],
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Digital Healthcare News",
  description: "해외 Digital Healthcare 뉴스를 한국어로 요약해 보여주는 카드 앱",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <ClerkProvider>
      <html lang="ko" className={`${plexSansKr.variable} ${geistMono.variable} h-full antialiased`}>
        <body className="min-h-full flex flex-col bg-slate-50 dark:bg-slate-950">
          {children}
          <SiteFooter />
        </body>
      </html>
    </ClerkProvider>
  );
}
