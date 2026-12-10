# UI 가이드 — Digital Healthcare news

앱 이름: **Digital Healthcare news**
메인 화면: 뉴스를 카드로 보여주는 대시보드. 스타일은 깔끔하고 읽기 편한 것을 최우선으로 한다.
스타일링은 Tailwind CSS 4 유틸리티 클래스로만 작성한다 (별도 CSS 파일은 `globals.css`의 테마 변수 외에 추가하지 않는다).

## 1. 디자인 원칙

- **읽기 우선**: 본문 대비를 충분히 확보하고, 줄 간격을 넉넉히 둔다. 장식은 최소화한다.
- **여백으로 구분**: 선·그림자보다 여백과 옅은 테두리로 영역을 나눈다.
- **한 가지 강조색**: 강조색은 teal 하나만 쓴다 (헬스케어 느낌, 과하지 않음). 나머지는 slate 계열 무채색.
- **정보 최소화**: 카드에는 한국어 제목, 카테고리, 소스, 발행일, 요약, 원문 링크, 'Notion 저장', 삭제(X) 버튼만 둔다. 영문 원제목과 썸네일은 표시하지 않는다.
- **라이트/다크 모두 지원**: `dark:` 변형을 함께 지정한다 (`globals.css`가 `prefers-color-scheme`로 전환).

## 2. 색상

| 용도 | 라이트 | 다크 |
|---|---|---|
| 페이지 배경 | `bg-slate-50` | `dark:bg-slate-950` |
| 카드/표면 | `bg-white` | `dark:bg-slate-900` |
| 테두리 | `border-slate-200` | `dark:border-slate-800` |
| 제목 텍스트 | `text-slate-900` | `dark:text-slate-100` |
| 본문 텍스트 | `text-slate-600` | `dark:text-slate-300` |
| 보조 텍스트(소스·날짜) | `text-slate-500` | `dark:text-slate-400` |
| 강조(주요 버튼·선택된 칩) | `bg-teal-600 text-white hover:bg-teal-700` | `dark:bg-teal-500 dark:hover:bg-teal-400` |
| 포커스 링 | `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600` | 동일 |
| 오류 | `text-red-600` | `dark:text-red-400` |
| 성공('저장됨') | `text-emerald-600` | `dark:text-emerald-400` |

## 3. 타이포그래피

- 폰트: IBM Plex Sans KR 400·500·600 (`font-sans`, `layout.tsx`에서 `next/font`로 설정). 한글·영문 모두 이 글꼴이다.
- 앱 이름: `text-xl font-semibold tracking-tight`
- 카드 제목: `text-lg font-semibold leading-[1.5] tracking-[-0.01em]`
- 본문·요약: `text-sm leading-7` (줄 길이가 길어지지 않도록 카드 폭으로 제한)
- 메타 정보: `text-xs`
- 한글 줄바꿈: 카드 제목·요약에 `break-keep`을 사용해 단어 중간에서 끊기지 않게 한다.

## 4. 레이아웃

```
┌──────────────────────────────────────────────┐
│ 헤더: Digital Healthcare news   [뉴스 가져오기] [설정] [사용자] │
├──────────────────────────────────────────────┤
│ 카테고리 칩: [전체] [투자·펀딩] [AI·디지털 도구] … [＋ 카테고리 추가] │
├──────────────────────────────────────────────┤
│ 결과 안내줄 (새 기사 N건 / 실패한 소스)                    │
│ ┌────────┐ ┌────────┐ ┌────────┐                      │
│ │ 카드    │ │ 카드    │ │ 카드    │   (최신 발행일 순)    │
│ └────────┘ └────────┘ └────────┘                      │
└──────────────────────────────────────────────┘
```

- 페이지 컨테이너: `mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8`
- 본문 영역: `py-6 sm:py-8`, 섹션 간격 `space-y-6`
- 카드 그리드: `grid gap-5 sm:grid-cols-2 lg:grid-cols-3`
- 반응형 기준: 모바일 1열 → `sm`(640px) 2열 → `lg`(1024px) 3열

## 5. 컴포넌트

### 5.1 헤더

- 상단 고정: `sticky top-0 z-10 border-b border-slate-200 bg-white/80 backdrop-blur dark:border-slate-800 dark:bg-slate-950/80`
- 내부: `flex h-14 items-center justify-between`
- 좌측: 앱 이름 'Digital Healthcare news' (`text-xl font-semibold tracking-tight`)
- 앱 이름 옆: 뉴스 총 개수 배지 '총 N개의 뉴스' (카테고리 배지와 같은 스타일, 5.3). 카테고리·검색과 무관한 전체 수이며, 모바일에서는 앱 이름 아래에 둔다.
- 우측: '뉴스 가져오기'(주요 버튼), 설정 링크, Clerk `UserButton`
- 모바일에서는 버튼 텍스트를 유지하고 설정 링크는 아이콘만 둔다.

### 5.2 카테고리 영역 (뉴스 카드 목록 바로 위)

- 컨테이너: `flex flex-wrap items-center gap-2` (줄바꿈 허용. 모바일에서 가로 스크롤을 쓰지 않는다)
- **카테고리 칩**: 맨 앞에 '전체', 이어서 등록된 카테고리 순서대로.
  - 기본: `rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-sm text-slate-600 hover:border-slate-300 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800`
  - 선택됨: `border-teal-600 bg-teal-600 text-white hover:bg-teal-700 dark:border-teal-500 dark:bg-teal-500` 에 `aria-pressed="true"`
  - 칩은 `<button type="button">`으로 만든다.
- **카테고리 추가 버튼**: 칩 목록의 **맨 끝**에 위치. 칩과 구분되도록 점선 테두리를 쓴다.
  - `inline-flex items-center gap-1 rounded-full border border-dashed border-slate-300 px-3.5 py-1.5 text-sm text-slate-500 hover:border-teal-600 hover:text-teal-600 dark:border-slate-700 dark:hover:border-teal-400 dark:hover:text-teal-400`
  - 내용: `＋` 아이콘 + '카테고리 추가', `aria-label="카테고리 추가"`
  - 클릭 시 이름·설명(분류 기준)을 입력하는 작은 모달 또는 인라인 폼을 연다. (카테고리 수정·삭제·재분류는 설정 > 카테고리 관리에서 한다.)

### 5.2.1 키워드 검색 (카테고리 줄의 오른쪽 끝)

- 자리가 모자라면 다음 줄 오른쪽으로 내려간다. 모바일에서는 한 줄 전체 폭을 쓴다.
- 검색어 입력창 + '검색'(주요 버튼). 버튼 클릭과 Enter 키로 검색한다.
- 검색 중에는 '검색 해제'(텍스트 버튼)와 결과 건수(`role="status"`)를 보여준다.
- 결과가 없을 때: '검색어에 맞는 기사가 없습니다.'

### 5.3 뉴스 카드

- 컨테이너: `group flex flex-col rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900`
- hover: 2px 떠오름(`hover:-translate-y-0.5`), teal 테두리(`hover:border-teal-300`, 다크 `teal-800`), `hover:shadow-md`, 파형 구분선이 teal로 그어짐. `motion-reduce`에서는 움직임 없이 색만 바뀐다.
- 구성 순서 (위 → 아래):
  1. **상단**: 카테고리 배지(왼쪽) + 삭제(X) 버튼(오른쪽)
     - 카테고리 배지: `rounded-full bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-800 dark:bg-teal-950 dark:text-teal-300`
     - 삭제 버튼: 36px 아이콘 버튼(`size-9`, `text-slate-500 hover:text-red-600`), `aria-label` 지정. 누르면 확인 창 없이 바로 삭제하고, 처리 중에는 카드를 `opacity-50`으로 흐리게 한다. 실패하면 하단에 오류 문구를 표시.
  2. **한국어 제목**: `mt-4 text-lg font-semibold leading-[1.5] break-keep wrap-anywhere text-slate-900 dark:text-slate-50`
  3. **요약**: `mt-3 text-sm leading-7 break-keep wrap-anywhere text-slate-600 dark:text-slate-300`
     - 접힘 상태 `line-clamp-3`, 펼침 상태는 클래스 제거. '더 보기/접기' 텍스트 버튼에 `aria-expanded` 지정.
  4. **파형 구분선** (`mt-auto pt-4`): 생체신호 모양의 1px 선. 장식이므로 `aria-hidden`. 카드 hover 또는 카드 안 키보드 포커스 때 teal로 바뀐다.
  5. **하단**:
     - 좌: 소스(`text-[0.8125rem] font-semibold text-slate-800`) 아래에 발행일(`text-xs tabular-nums text-slate-500`)
     - 우: '원문 보기 ↗' 링크(`target="_blank" rel="noopener noreferrer"`) + '뉴스 저장' 보조 버튼. 저장 후에는 '저장됨'(`text-emerald-700`)으로 바뀌고 비활성화. 실패하면 하단에 오류 문구를 표시.
- 카드 전체를 링크로 만들지 않는다. 클릭 대상은 삭제 버튼, 요약 토글, 원문 링크, 저장 버튼 네 가지뿐이다.

### 5.4 버튼

| 종류 | 클래스 |
|---|---|
| 주요 | `inline-flex items-center justify-center rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-teal-500 dark:hover:bg-teal-400` |
| 보조 | `rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800` |
| 텍스트 | `text-sm font-medium text-teal-700 hover:underline dark:text-teal-400` |

- 모든 버튼에 `focus-visible` 포커스 링을 적용한다.
- 최소 터치 영역은 약 36px 이상을 유지한다.

### 5.5 뉴스 가져오기 상태 표시

- **로딩**: 버튼을 `disabled`로 바꾸고 텍스트를 '가져오는 중…'으로 교체, 작은 스피너(`animate-spin`) 표시.
- **결과 안내줄**: 카테고리 영역과 카드 목록 사이에 `rounded-lg px-4 py-2.5 text-sm`로 표시.
  - 성공: `bg-teal-50 text-teal-800 dark:bg-teal-950 dark:text-teal-200` — 예: '새 기사 7건을 가져왔습니다.'
  - 일부 실패: `bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-200` — 예: '새 기사 5건. 실패한 소스: CB Insights'
- 결과 안내줄은 `role="status"`로 두어 스크린리더가 읽게 한다.

### 5.6 빈 상태·로딩

- 기사가 없을 때: 카드 영역 중앙에 `py-20 text-center text-slate-500` — '아직 기사가 없습니다. 상단의 \'뉴스 가져오기\'를 눌러 보세요.'
- 선택한 카테고리에 기사가 없을 때: '이 카테고리에는 기사가 없습니다.'
- 목록 로딩(스켈레톤): 카드와 같은 크기의 `animate-pulse` 박스 6개 (`bg-slate-200 dark:bg-slate-800`).

### 5.7 카테고리 추가 모달

- 오버레이: `fixed inset-0 z-20 grid place-items-center bg-slate-900/40 p-4`
- 패널: `w-full max-w-md rounded-xl bg-white p-6 shadow-xl dark:bg-slate-900`
- 필드: 이름(필수), 설명(Claude의 분류 기준, 여러 줄)
  - 입력창: `w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/30 dark:border-slate-700 dark:bg-slate-950`
- 하단: 우측 정렬 '취소'(보조) + '추가'(주요). 이름이 비었거나 중복이면 입력창 아래에 `text-xs text-red-600`으로 오류 표시.
- Esc 키와 오버레이 클릭으로 닫힌다. 열릴 때 이름 입력창에 포커스.

### 5.8 푸터

- 모든 화면의 맨 아래 (`layout.tsx`에서 `site-footer.tsx` 렌더링). 고정하지 않고, 내용이 짧으면 화면 아래에 붙는다.
- 컨테이너: `mt-auto border-t border-slate-200 dark:border-slate-800`
- 문구: 'Copyright 2026 Digital Healthcare news수집기. Powered by Claude.' — 가운데 정렬 `text-xs text-slate-500 dark:text-slate-400`

## 6. 간격·모서리·그림자 규칙

- 간격은 4의 배수 스케일만 쓴다 (`gap-2`, `gap-4`, `p-5`, `py-6` 등).
- 모서리: 칩·배지는 `rounded-full`, 카드·모달은 `rounded-xl`, 버튼·입력창은 `rounded-lg`.
- 그림자: 기본은 없음. 카드 hover는 `shadow-md`, 모달은 `shadow-xl`만 허용.

## 7. 접근성

- 텍스트 대비는 WCAG AA 이상 (본문 `slate-600` on 흰색, 다크 `slate-300` on `slate-900`).
- 색에만 의존하지 않는다: 선택된 칩은 `aria-pressed`, 저장됨은 텍스트로 함께 표시.
- 모든 상호작용 요소는 키보드로 접근 가능해야 하며 포커스 링이 보여야 한다.
- 아이콘만 있는 버튼에는 `aria-label`을 붙인다.
- `<html lang="ko">`는 이미 설정되어 있다.

## 8. 구현 메모

- 이 앱은 Next.js 16 (Cache Components) 기반이다. 서버 컴포넌트에서 DB를 읽고, 칩 선택·요약 토글·모달·버튼처럼 상호작용이 필요한 부분만 `"use client"` 컴포넌트로 분리한다.
- 세션이나 요청 데이터를 읽는 컴포넌트는 `<Suspense>` 안에 둔다 (`CLAUDE.md` 참고).
- 컴포넌트 위치 제안: `src/components/` 아래 `site-header.tsx`, `category-bar.tsx`, `add-category-dialog.tsx`, `news-card.tsx`, `news-grid.tsx`, `fetch-news-button.tsx`.
- 현재 `globals.css`의 `body`는 `font-family: Arial`을 지정하고 있어 Geist가 적용되지 않는다. 대시보드 작업 시 `font-family: var(--font-sans)`로 바꾸는 것을 권장한다.
