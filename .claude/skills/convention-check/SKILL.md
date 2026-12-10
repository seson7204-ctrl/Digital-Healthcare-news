---
name: convention-check
description: 커밋 전 변경된 코드를 검토한다. 코딩 컨벤션 준수 여부와 코드 품질을 점검한다.
disable-model-invocation: true
allowed-tools: Bash(git*)
---

# 컨벤션 검사

커밋 전에 변경된 코드의 품질을 검토한다. 코드를 고치거나 커밋하지 않는다.

## 1. 변경된 코드 가져오기

git 명령은 Bash 도구로 실행한다.

- `git branch --show-current`로 현재 브랜치를 확인한다.
- `git diff --merge-base main`으로 이 브랜치에서 바뀐 내용(커밋한 것과 커밋하지 않은 것)을 가져온다.
- `git status --short --untracked-files=all`로 새 파일을 찾아 그 내용도 읽는다.
- `.ts`, `.tsx`, `.js`, `.mjs` 코드만 검토한다. 생성 파일(`node_modules`, `.next`, `drizzle/`)과 `.env*`는 제외한다.
- 검토할 코드 변경이 없으면 "검토할 코드 변경이 없습니다."라고 알리고 멈춘다.

## 2. 규칙별로 판정하기

- [conventions.md](conventions.md)를 읽는다.
- 그 안의 규칙을 하나도 빠뜨리지 말고 각각 **통과** 또는 **개선 필요**로 표시한다.
- 추가하거나 고친 코드를 기준으로 판정한다. 해당하는 코드가 없는 규칙은 "통과(해당 없음)"로 표시한다.

## 3. 개선 방법 알리기

**개선 필요** 항목마다 `파일:줄`, 이유, 수정 전후 코드 예시를 보여 준다.

## 4. 마무리

모든 항목이 통과이면 "커밋 준비가 완료되었습니다"를 출력한다. 하나라도 개선 필요가 있으면 이 문구를 출력하지 않는다.

## 참조 파일

- 검토 기준: [conventions.md](conventions.md)
