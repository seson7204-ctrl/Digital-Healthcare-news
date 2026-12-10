# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 프로젝트 개요

국내외 Digital Healthcare 뉴스를 RSS로 수집하고, Claude가 한국어로 번역·요약·카테고리 분류해 카드로 보여주는 **개인용 단일 사용자 웹앱**이다. 요구사항의 기준 문서는 `PRD.md`(한국어)이며, 구현 전에 읽는다.

구현 완료: 1단계(Clerk 로그인), 2단계(DB 연결·스키마·마이그레이션·시드), 3단계(RSS 수집·'뉴스 가져오기' 버튼·카드 목록·페이지 나누기·Claude 번역·요약·분류), 5단계(Notion 저장). 아직 없음: 4단계 카테고리 관리(추가·수정·삭제·재분류). 카테고리 칩 필터는 동작하고 '카테고리 추가' 버튼은 비활성 상태다.

수집 직후의 기사는 `titleKo`·`categoryId`가 null이고(null = 미처리) `summaryKo`에는 RSS 원문 요약이 들어 있다. 이어서 Claude가 `titleKo IS NULL`인 기사를 처리하며 `summaryKo`를 한국어 요약으로 덮어쓴다. 처리에 실패한 기사는 원문 상태로 남고(화면은 원문 제목을 보여준다) 다음 '뉴스 가져오기' 때 다시 시도한다.

## UI 가이드

화면·컴포넌트를 만들거나 수정할 때는 `ui.md`를 먼저 읽고 따른다. 색상(teal 단일 강조색 + slate), 타이포, 레이아웃, 카테고리 칩·뉴스 카드·버튼·모달의 Tailwind 클래스 규칙이 정리되어 있다.

## 인증 구조

- 로그인은 별도 `/sign-in` 페이지 없이 `/`의 Clerk 모달로만 처리한다 (`src/components/sign-in-gate.tsx`가 미로그인 시 모달을 연다). 뉴스 목록은 `/dashboard`이며, 로그인한 상태로 `/`에 접속하면 `src/proxy.ts`가 `/dashboard`로 보낸다.
- `src/proxy.ts`(Next 16에서 middleware를 대체)가 접근을 제어한다. 미로그인 상태에서는 `/`만 열리고, 다른 페이지는 `/`로 리다이렉트하며 `/api`·`/trpc`는 401을 반환한다. **새 라우트는 기본적으로 로그인 필요**이므로 공개 경로를 따로 추가할 일이 없다.
- Clerk v7에서는 `<SignedIn>`/`<SignedOut>`이 제거되었다. `<Show when="signed-in" | "signed-out">`을 쓴다. 세션을 읽는 컴포넌트는 Cache Components 때문에 `<Suspense>` 안에 둔다.
- 본인 외 가입 차단은 코드가 아니라 Clerk 대시보드(Restrictions) 설정이다.

## 기술 스택

| 영역 | 선택 |
|---|---|
| 프레임워크 | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4 |
| 로그인 | Clerk (본인 계정만 허용) |
| DB | Neon (PostgreSQL) + Drizzle ORM |
| 번역·요약·분류 | Claude API (Haiku급 경량 모델 우선) |
| Notion 저장 | Notion API 직접 호출 (내부 통합 토큰) |
| 실행 | localhost 우선. 배포는 미정 |

설치됨: `@clerk/nextjs`, `drizzle-orm`, `@neondatabase/serverless`, `dotenv`, `rss-parser`, `@anthropic-ai/sdk`, `drizzle-kit`(dev), `tsx`(dev, 시드 스크립트 실행용). Notion은 SDK 없이 `fetch`로 호출한다.

## 명령어

```bash
npm run dev      # 개발 서버 (localhost:3000)
npm run build    # 프로덕션 빌드
npm run lint     # ESLint (eslint 10, flat config: eslint.config.mjs)
npx tsc --noEmit # 타입 검사
npx next typegen # .next/types 재생성
npm run db:generate # schema.ts 변경 → drizzle/ 에 SQL 마이그레이션 생성
npm run db:migrate  # 마이그레이션을 Neon(DATABASE_URL)에 적용
npm run db:studio   # Drizzle Studio
npm run db:seed     # 소스 25개·초기 카테고리 시드 (scripts/seed.ts, 여러 번 실행해도 안전)
```

테스트 러너는 아직 설정되어 있지 않다.

`.env.local` 필수 키: `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `DATABASE_URL`, `ANTHROPIC_API_KEY`, `NOTION_API_TOKEN`, `NOTION_DATABASE_ID`. 환경변수 이름은 대소문자를 정확히 맞춘다 (Windows는 구분하지 않지만 배포 환경은 구분한다).

## 커스텀 명령어

### `/news-workflow [브랜치-이름]`

새 기능을 개발할 때 사용한다. 정의 파일은 `.claude/commands/news-workflow.md`(프로젝트 전용 명령이며 저장소에 포함된다).

1. 현재 상태를 확인한다. `main`이 아니면 경고하고 이동할지 묻는다. 커밋하지 않은 변경이 있으면 처리 방법을 묻는다.
2. 전달받은 이름으로 새 브랜치를 만든다. 이름이 없으면 개발할 기능을 묻고 영어 소문자-하이픈 형식으로 제안한다.
3. "이제 개발을 시작하세요!"라고 안내하고, 이 파일의 기술 스택과 컨벤션을 다시 알려 준다.
4. 사용자가 `완료` 또는 `done`을 입력하면 변경 파일 목록과 커밋 메시지를 제안하고, 확인받은 뒤 커밋해 `main`에 병합한다.
5. 병합 후 작업 내용을 요약한다.

push와 브랜치 삭제는 사용자가 요청할 때만 한다.

## Next.js 관련 주의

- **이 Next.js(16.x)는 학습 데이터와 다르다.** 코드를 쓰기 전에 `node_modules/next/dist/docs/`의 관련 가이드를 읽는다 (`AGENTS.md`도 같은 지시).
- `next.config.ts`에서 `cacheComponents: true`, `partialPrefetching: true`가 켜져 있다. 데이터 패칭·캐싱 방식이 기존 App Router와 다르므로 서버 컴포넌트·라우트 핸들러를 쓰기 전에 문서를 확인한다.
- Tailwind 4는 `next.config.ts`의 `turbopack.rules`에서 `@tailwindcss/turbopack` 로더로 연결된다.
- `LayoutProps` 등 라우트 타입은 `.next/types`에서 생성되는 전역 타입이다. `.next`를 지우면 `tsc`가 실패하므로 `npx next typegen`으로 복구한다.
- import 별칭은 `@/*` → `src/*`.

## 데이터 모델 (Drizzle, 단일 사용자)

스키마는 `src/db/schema.ts`, 연결은 `src/db/index.ts`(`db`, Neon HTTP 드라이버)에 있다. PK는 정수 identity, 시각은 timestamptz. TS는 camelCase, DB 컬럼은 snake_case이며 `casing: "snake_case"`가 `src/db/index.ts`와 `drizzle.config.ts` **두 곳에서 같아야 한다**. 스키마를 바꾸면 `db:generate` → `db:migrate` 순서로 진행한다.

- `categories(id, name[유니크], description, isSystem, createdAt)` — `description`은 Claude의 분류 기준. `isSystem`은 PRD에 없는 추가 컬럼으로, '기타'를 이름이 아닌 플래그로 식별한다 (삭제 불가, 삭제된 카테고리의 기사가 이동하는 대상).
- `sources(id, name[유니크], feedUrl[유니크], active)` — RSS 소스를 DB로 관리해 추가·비활성화 가능.
- `articles(id, sourceId, url[유니크], titleOrig, titleKo[nullable], summaryKo[nullable], categoryId[nullable], publishedAt[nullable], author[nullable], fetchedAt)` — `url` 유니크가 중복 방지의 기준이다(저장 전에 추적 파라미터·해시·끝 슬래시를 제거해 정규화한다). `titleKo`·`summaryKo`·`categoryId`는 Claude 처리 전까지 비어 있을 수 있다. `titleOrig`는 저장하되 `titleKo`가 없을 때만 화면에 대신 쓴다. `sourceId`·`categoryId` FK는 `restrict`이므로 **카테고리를 지우기 전에 앱 로직(트랜잭션)에서 기사를 '기타'로 옮겨야 한다**.
- `notion_connection(id[항상 1, check 제약], accessToken[암호화된 값만], databaseId[nullable], updatedAt)` — 단일 행.
- `notion_saves(id, articleId[유니크, cascade], notionPageId, savedAt)` — 중복 저장 방지와 '저장됨' 표시에 사용.

시드(`npm run db:seed`): 소스 25개(아래)와 초기 카테고리 `투자·펀딩 / AI·디지털 도구 / 정책·규제 / 시장 분석 / 기타`.

## 화면

- 로그인 (Clerk)
- 헤더: 앱 이름 옆에 '총 N개의 뉴스' 배지 (카테고리·검색과 무관한 `articles` 전체 수)
- 메인: 상단에 '뉴스 가져오기' 버튼과 카테고리 칩(전체 포함), 아래에 카드 목록 (최신 발행일 순). 한 페이지에 카드 9개씩 보여주고, 목록 아래 페이지 이동(처음·이전·번호·다음·끝)을 둔다. 번호는 첫·마지막 페이지와 현재 앞뒤 2페이지만 보이고 이어지지 않는 자리는 `…`로 줄인다. 페이지는 `?page=N`(카테고리와 함께면 `?category=ID&page=N`)이다.
- 설정 > 카테고리 관리 (추가·수정·삭제·'재분류' 버튼)

키워드 검색: 카드 목록 위, 카테고리 줄 오른쪽 끝의 입력창에서 '검색' 버튼이나 Enter로 실행한다. 한국어 제목·원문 제목·요약을 대소문자 구분 없이 찾고, 선택한 카테고리 안에서 검색한다. 주소는 `?q=검색어`이며 카테고리·페이지 이동 때도 유지한다.

카드 구성: 한국어 제목, 카테고리, 소스, 발행일, 요약(펼침/접힘), 원문 링크, '뉴스 저장' 버튼(저장 후 '저장됨'), 오른쪽 상단의 삭제(X) 버튼. 영문 원제목과 썸네일은 표시하지 않는다.

## 동작 규칙

**접근 제어**
- 미로그인 상태로는 어떤 페이지·API도 접근할 수 없다. 본인 계정 외 가입은 허용하지 않는다.

**뉴스 가져오기**
- 버튼 클릭으로만 실행한다 (스케줄러 없음). 활성 소스별로 **지난 24시간 이내**(논문 피드·PubMed·NHS는 **10일 이내**) 항목을 최신순 최대 10건 가져온다 (발행일이 없는 항목은 포함). 구현은 `src/lib/rss/`(`fetch-feed.ts`, `ingest.ts`)와 Server Action `src/app/actions/fetch-news.ts`다.
- 종합·IT 전반 피드(전자신문 AI, 지디넷코리아, 바이라인네트워크, 연합뉴스)는 제목·RSS 요약에 헬스케어 키워드가 있는 항목만 남긴 뒤 10건을 고른다 (`src/lib/rss/healthcare-filter.ts`. 대상은 피드 URL로 지정하므로 소스를 바꾸면 여기도 고친다).
- 원문 URL 기준 이미 저장된 기사는 건너뛴다 (`ON CONFLICT (url) DO NOTHING`). 원문 제목과 RSS 요약을 먼저 저장한 뒤, 미처리 기사(최신순 최대 300건, 동시 4건)에 Claude를 호출해 한국어 제목·요약·카테고리를 한 번에 받는다. 구현은 `src/lib/claude/`(`client.ts`에 모델 ID, `prompt.ts`, `enrich.ts`)다.
- 한 소스가 실패해도 나머지는 계속 처리하고, 한 기사의 번역이 실패해도 나머지는 계속 처리한다. 로딩 상태와 결과(새 기사 N건, 번역 건수, 실패한 소스)를 화면에 표시한다.
- 최대 약 250건(소스 25개 × 10건) 규모이며, Claude 처리는 한 번에 300건까지다 (300건을 넘는 미처리분은 다음 실행 때 처리). 배포 시 서버리스 시간 제한을 고려한다.

**카테고리**
- 기사당 카테고리 1개. Claude는 현재 등록된 카테고리 중에서만 고르고, 해당이 없으면 '기타'로 분류한다.
- 카테고리 삭제 시 해당 기사는 '기타'로 이동한다. '기타'는 삭제할 수 없다.
- 저장된 기사의 자동 재분류는 하지 않는다. '재분류' 버튼을 눌렀을 때만 실행한다.

**뉴스 삭제**
- 카드의 X 버튼을 누르면 확인 없이 `articles` 행을 지운다 (Server Action `src/app/actions/delete-news.ts`). `notion_saves` 기록은 cascade로 함께 지워지고, Notion 페이지는 남는다.
- 삭제 기록은 남기지 않는다. 지운 기사가 아직 RSS 수집 범위(소스별 수집 기간 이내 또는 발행일 없음)에 있으면 다음 '뉴스 가져오기' 때 다시 들어온다.

**Notion 저장**
- 저장 내용: 한국어 제목, 요약, 카테고리, 원문 URL, 발행일. 성공하면 카드에 '저장됨'을 표시하고 중복 저장을 막는다.
- Notion API를 직접 호출한다 (`src/lib/notion/create-page.ts`, Server Action `src/app/actions/save-news.ts`). 토큰과 대상 DB는 `NOTION_API_TOKEN`·`NOTION_DATABASE_ID` 환경변수이며, Notion에서 해당 DB에 통합을 연결해야 한다.
- DB 속성: `제목`(title), `요약`(text), `출처`(url, 원문 URL), `카테고리`(multi_select). 발행일·소스는 속성이 없어 페이지 본문에 적는다.

## 뉴스 소스

| 소스 | 상태 | 피드 URL |
|---|---|---|
| Rock Health | 사용 | `https://rockhealth.com/feed/` (rockhealth.org는 403) |
| CB Insights | 사용 | `https://www.cbinsights.com/research/feed/` (`/newsletter/feed`는 댓글 피드라 부적합) |
| 전자신문 바이오 / AI | 사용 | `http://rss.etnews.com/20042.xml`, `http://rss.etnews.com/04046.xml` |
| 청년의사 | 사용 | `https://www.docdocdoc.co.kr/rss/allArticle.xml` |
| 라포르시안 | 사용 | `https://www.rapportian.com/rss/allArticle.xml` |
| 의협신문 | 사용 | `https://www.doctorsnews.co.kr/rss/allArticle.xml` |
| 히트뉴스 | 사용 | `https://www.hitnews.co.kr/rss/allArticle.xml` |
| 팜뉴스 | 사용 | `https://www.pharmnews.com/rss/allArticle.xml` |
| 지디넷코리아 | 사용 | `https://feeds.feedburner.com/zdkorea` (IT 전반) |
| 바이라인네트워크 | 사용 | `https://byline.network/feed/` (IT 전반) |
| 연합뉴스 | 사용 | `https://www.yna.co.kr/rss/news.xml` (종합 뉴스) |
| 메디칼트리뷴 | 사용 | `https://www.medical-tribune.co.kr/rss/allArticle.xml` |
| 의학신문 | 사용 | `https://www.bosa.co.kr/rss/allArticle.xml` |
| MedTech Dive | 사용 | `https://www.medtechdive.com/feeds/news/` |
| MedCity News | 사용 | `https://medcitynews.com/feed/` |
| Fierce Healthcare | 사용 | `https://www.fiercehealthcare.com/rss/xml` (Health Tech 섹션 피드는 비어 있어 전체 피드) |
| News-Medical | 사용 | `https://www.news-medical.net/syndication.axd?format=atom` |
| NHS England Digital | 사용 | `https://digital.nhs.uk/feed/tech-talk-feed.xml`, `https://digital.nhs.uk/feed/transformation-blog-feed.xml` (글이 드묾) |
| npj Digital Medicine | 사용 | `https://www.nature.com/npjdigitalmed.rss` (논문, 날짜만 제공) |
| JMIR | 사용 | `https://www.jmir.org/feed/atom` (논문) |
| Lancet Digital Health | 사용 | `https://www.thelancet.com/rssfeed/landig_online.xml` (온라인 선공개 논문) |
| Cochrane | 사용 | `https://www.cochrane.org/evidence/rss` |
| PubMed | 사용 | RSS가 아닌 NCBI E-utilities API (`src/lib/rss/pubmed.ts`). 검색식은 `scripts/seed.ts`: digital health, mobile health, bio signal, wearable (OR). sensor는 wearable·bio·health가 함께 나올 때만 |
| Digital Health | 보류 | `https://www.digitalhealth.net/feed/` 봇 접근 403 |
| CMS | 보류 | RSS 링크 미발견. HTML 스크래핑은 추후 검토 |
| Omdia | 보류 | 봇 접근 403, RSS 미확인 |

## 보안·비용·저작권

- API 키와 Notion 토큰은 환경변수로만 다루고 클라이언트에 노출하지 않는다.
- Claude에는 RSS 요약·본문 일부만 전달하고, 카드에는 항상 원문 링크를 함께 표시한다.
- 미처리 기사만 Claude로 처리한다. 모델 ID와 API 사양은 변경할 때 확인한다 (추측하지 말 것).

## 구현 순서

1. Clerk 로그인 (본인 계정만 허용)
2. Neon/Drizzle 스키마, 마이그레이션, 시드 (완료)
3. RSS 수집 + 카드 UI + 페이지 나누기 + Claude 번역·요약·분류 (완료)
4. 카테고리 CRUD + 재분류 버튼 (남음, 필터는 완료)
5. Notion API 연동 + '뉴스 저장' 버튼 (완료)
6. (선택) CMS 스크래핑, Omdia 대안 조사

## 미결 사항

- **Notion 연결 화면**: 환경변수 방식으로 바꿔 설정 > Notion 연결(OAuth)은 만들지 않았다. `notion_connection` 테이블은 쓰지 않는다.
- **배포 환경**: 미정. 배포 시 서버리스 실행 시간을 다시 점검한다.

## 검증 기준

- 로그인 없이 접근하면 로그인 화면으로 이동하고, 본인 외 계정은 가입할 수 없다.
- '뉴스 가져오기' 후 Rock Health, CB Insights 카드가 한국어로 표시된다.
- 같은 버튼을 다시 눌러도 중복 카드가 생기지 않는다.
- 카테고리 필터와 추가·수정·삭제가 동작하고, 삭제된 카테고리의 기사가 '기타'로 이동한다.
- '재분류' 버튼으로 기존 기사의 카테고리가 갱신된다.
- '뉴스 저장' 후 지정한 DB에 행이 생기고 카드에 '저장됨'이 표시된다.
