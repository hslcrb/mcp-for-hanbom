# 2026-12-04 개발기 | 삼언어 통합 개발기와 TSX 자동 생성

## 배경
기존 /development 페이지는 공개 날짜별 Markdown을 빌드 시 JSON으로 변환한다. 기존 원문과 읽기 전용 REST/MCP 구조는 그대로 두고, 대표 개발 과정을 한국어·영어·일본어로 대응시키는 별도 통합 원천을 추가했다. 전체 Git 역사 조사가 끝난 것처럼 표현하지 않는다.

## 변경
- 단일 원천: [통합 원천](integrated-history/p08.md). 5개 대응 절, 언어 3개, 고정 원본 근거 7개. 학교 공공데이터와 조회 경계, 지속형 캐시, UI 상태, 실패와 검증 한계를 서술한다.
- scripts/generate-integrated-history.mjs: 제한된 Markdown 문법을 구조화하고 언어·절·근거·숫자 순서 일치를 확인한다. 원본 문구는 JSON 문자열 데이터로만 TSX에 들어가고 React 텍스트로 렌더된다. HTML/MDX 실행과 임의 URL을 허용하지 않는다. 파일을 읽고 검증한 후 임시 파일을 rename하여 생성물을 교체한다.
- 기존 prepare:journal → prebuild/predev에 연결하고 생성된 TSX는 Git 추적에서 제외한다. 기존 디자인 CSS와 ThemeSwitch를 활용하는 /development/integrated-history를 추가하고 기존 개발기 메뉴에서 연결한다. 의존성, lockfile, 데이터 처리 및 운영 인증 설정은 변경하지 않았다.

## 실제 시험 (부분 소스 미러)
GitHub 원본 브랜치에서 읽은 3개 파일을 로컬로 재현하고 git hash-object로 blob 일치를 확인했다.
- 원천: f89d6cbfb5b23687ba6f59e4643acbe0be5ff257
- 생성기: 02dc4738bcda18938d182c9798634bca49fe1d5d
- 시험: e8e3dcbdb4e648326f93ed2a2c34b9c789c4eda2
- Node v22.16.0, npm 10.9.2, TypeScript 5.8.3.
- node --test test/integrated-history.test.mjs: 3/3 통과, exit 0. 정상 원천, 누락 언어·중복 절·잘못된 근거·URL·HTML·날짜 불일치 거부, Markdown 수정 후 생성물 반영·타 언어 보존·실패 시 마지막 정상 생성물 보존 시험.
- node --input-type=module로 generateIntegratedHistory() 실행: exit 0, 원천 SHA-256 9a7c06d1804ace0e2f6a44e8e55ac256494ddc9dba98c5237ad98aebb3e9d49b, 생성 TSX SHA-256 caa3dbea3fbe29088a538ccb757d8c41e0b9cd76176ba6373d48365933f90a2d.
- TypeScript transpileModule(ReactJSX, ES2022, ESNext, reportDiagnostics): 문법 진단 0, exit 0. 전체 타입 검사 또는 React/Next 렌더 시험과 동일하지 않다.

## 미완료와 회고
GIT_TERMINAL_PROMPT=0 timeout 12 git clone --no-checkout https://github.com/hslcrb/mcp-for-hanbom.git repo 명령이 exit 128, Could not resolve host: github.com 으로 실패했다. 로컬 Node도 원래 Node 24 계약과 다르다. 따라서 이 실행은 전체 checkout, npm ci, npm run check/build, 실제 디자인/브라우저/운영 검증을 통과한 것이 아니다. 전체 역사와 부모별 diff, 태그 및 실제 과거 화면 검증도 남아 있다. 별도 배포는 수행하지 않았다.

기존 공개 문서·코드에 대한 확인 가능한 증거만 사용했으며 학생의 개인 자료나 실제 인증정보를 복제하지 않는다. 단일 원천 구조의 제한된 문법은 안전성과 유지보수의 우선 선택이며, 표·코드블록·이미지 등의 추가 표현이 필요하면 테스트와 함께 확장해야 한다. 전체 역사와 실제 렌더 검증이 충족될 때까지 초안으로 유지한다.
