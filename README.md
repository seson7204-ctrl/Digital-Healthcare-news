# Digital Healthcare news

국내외 디지털 헬스케어 뉴스와 논문을 RSS와 PubMed API로 수집하고, Claude가 한국어로 번역·요약·분류해 카드로 보여주는 개인용 웹앱입니다. 보관할 뉴스는 버튼 한 번으로 Notion 데이터베이스에 저장합니다.

## 주요 기능

- **로그인**: Clerk 로그인 후에만 사용할 수 있습니다.
- **뉴스 가져오기**: 버튼을 누르면 소스별로 지난 24시간(논문·NHS 소스는 10일) 이내 기사를 최대 10건 가져옵니다. 이미 저장한 기사는 건너뜁니다.
- **번역·요약·분류**: Claude가 한국어 제목, 요약, 카테고리를 만듭니다. 실패한 기사는 원문으로 보여주고 다음 실행 때 다시 시도합니다.
- **카드 목록**: 최신 발행일 순으로 한 페이지에 9개씩 보여주며, 카테고리별로 골라 볼 수 있습니다.
- **뉴스 저장**: 카드의 '뉴스 저장' 버튼으로 Notion에 저장하면 '저장됨'으로 바뀝니다.

아직 지원하지 않는 기능: 카테고리 추가·수정·삭제, 재분류.

## 뉴스 소스

총 25개 소스를 데이터베이스에서 관리합니다. 목록과 피드 주소는 [`scripts/seed.ts`](scripts/seed.ts)에 있습니다.

| 분류 | 소스 | 수집 기간 |
|---|---|---|
| 투자·시장 | Rock Health, CB Insights | 24시간 |
| 국내 의료·제약 | 전자신문 바이오, 청년의사, 라포르시안, 의협신문, 히트뉴스, 팜뉴스, 메디칼트리뷴, 의학신문 | 24시간 |
| 국내 IT·종합 | 전자신문 AI, 지디넷코리아, 바이라인네트워크, 연합뉴스 | 24시간 |
| 해외 헬스케어 | MedTech Dive, MedCity News, Fierce Healthcare, News-Medical | 24시간 |
| 해외 공공기관 | NHS England 기술 블로그, NHS England 디지털 전환 | 10일 |
| 논문·근거 | npj Digital Medicine, JMIR, Lancet Digital Health, Cochrane, PubMed | 10일 |

- **IT·종합 소스**는 제목이나 RSS 요약에 헬스케어 키워드가 있는 기사만 저장합니다.
- **PubMed**는 RSS 대신 NCBI E-utilities API로 digital health, mobile health, bio signal, wearable 관련 논문을 검색합니다.
- 발행일이 없는 항목은 수집 기간과 관계없이 포함합니다.

## 기술 스택

| 영역 | 사용 기술 |
|---|---|
| 프레임워크 | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4 |
| 로그인 | Clerk |
| 데이터베이스 | Neon (PostgreSQL), Drizzle ORM |
| 번역·요약·분류 | Claude API |
| 저장 | Notion API |

## 시작하기

### 준비물

- Node.js 20.9 이상
- [Clerk](https://dashboard.clerk.com), [Neon](https://neon.tech), [Claude API](https://console.anthropic.com), [Notion](https://www.notion.so/profile/integrations) 계정

### 1. 설치

```bash
git clone https://github.com/seson7204-ctrl/Digital-Healthcare-news.git
cd Digital-Healthcare-news
npm install
```

### 2. 환경변수

프로젝트 루트에 `.env.local` 파일을 만듭니다. 이 파일은 커밋하지 않습니다.

```env
# Clerk
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=
CLERK_SECRET_KEY=

# Neon PostgreSQL
DATABASE_URL=

# Claude API
ANTHROPIC_API_KEY=

# Notion
NOTION_API_TOKEN=
NOTION_DATABASE_ID=
```

개인용 앱이므로 Clerk 대시보드의 Restrictions 설정에서 본인 외 가입을 차단하세요.

### 3. Notion 데이터베이스

1. 아래 속성을 가진 데이터베이스를 만듭니다. 속성 이름과 유형이 정확히 같아야 합니다.

   | 속성 | 유형 | 저장 내용 |
   |---|---|---|
   | `제목` | 제목 | 한국어 제목 |
   | `요약` | 텍스트 | 요약 |
   | `출처` | URL | 원문 주소 |
   | `카테고리` | 다중 선택 | 기사 카테고리 |

2. Notion에서 내부 통합(integration)을 만들고 토큰을 `NOTION_API_TOKEN`에 넣습니다. 통합에는 콘텐츠 읽기·입력 권한이 필요합니다.
3. 데이터베이스의 `⋯` → `연결(Connections)`에서 그 통합을 추가합니다.
4. 데이터베이스 주소에서 `?v=` 앞의 32자리 값을 `NOTION_DATABASE_ID`에 넣습니다. `?v=` 뒤의 값은 보기(view) ID이므로 쓰지 않습니다.

뉴스 소스 이름과 발행일은 저장된 페이지의 본문에 기록됩니다.

### 4. 데이터베이스 초기화

```bash
npm run db:migrate   # 테이블 생성
npm run db:seed      # 뉴스 소스와 초기 카테고리 등록
```

초기 카테고리: 투자·펀딩, AI·디지털 도구, 정책·규제, 시장 분석, 기타

### 5. 실행

```bash
npm run dev
```

http://localhost:3000 에 접속해 로그인한 뒤 '뉴스 가져오기'를 누릅니다.

## 명령어

| 명령어 | 설명 |
|---|---|
| `npm run dev` | 개발 서버 실행 |
| `npm run build` | 프로덕션 빌드 |
| `npm run start` | 빌드 결과 실행 |
| `npm run lint` | ESLint 검사 |
| `npm run db:generate` | 스키마 변경으로 마이그레이션 생성 |
| `npm run db:migrate` | 마이그레이션 적용 |
| `npm run db:seed` | 초기 데이터 등록 |
| `npm run db:studio` | Drizzle Studio 실행 |

## 폴더 구조

```
src/
├─ app/          # 페이지와 Server Action
├─ components/   # 화면 컴포넌트
├─ db/           # Drizzle 스키마와 연결
├─ lib/
│  ├─ claude/    # 번역·요약·분류
│  ├─ notion/    # Notion 저장
│  └─ rss/       # 뉴스 수집
└─ proxy.ts      # 접근 제어
drizzle/         # 마이그레이션 SQL
scripts/         # 시드 스크립트
```

## 문제 해결

| 증상 | 확인할 것 |
|---|---|
| "새 기사가 없습니다" | 지난 24시간(논문·NHS 소스는 10일) 이내의 새 기사만 가져옵니다. |
| "NOTION_API_TOKEN가 설정되어 있지 않습니다" | `.env.local`의 변수 이름을 확인합니다. |
| "Notion 데이터베이스에 접근할 수 없습니다" | `NOTION_DATABASE_ID`와 통합 연결을 확인합니다. |

## 문서

- [`PRD.md`](PRD.md): 요구사항
- [`ui.md`](ui.md): UI 가이드

## 사용한 플러그인

- Frontend Design: UI 디자인 품질 향상
- commit-commands: 깃 워크플로 자동화
