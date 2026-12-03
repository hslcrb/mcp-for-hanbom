# 2026-12-03 개발기 | 전역 Pretendard GOV 타이포그래피

## 1. 요구와 변경 배경
기존 주아체 제목, 일반 Pretendard, MCP URL의 고정폭 글꼴, Fan Gallery serif 유틸리티가 서로 다른 타이포그래피를 사용했다. 모든 웹 UI에 사용자가 지정한 대한민국 공공서비스 환경용 Pretendard GOV 스택을 적용하고, 한곳에서 관리하도록 정리한다. 기존 API·MCP 계약과 Fan Gallery 원본 코드는 변경하지 않는다.

## 2. 전역 설계

```css
font-family: "Pretendard GOV Variable", "Pretendard GOV", -apple-system, BlinkMacSystemFont, system-ui, Roboto, "Helvetica Neue", "Segoe UI", "Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", sans-serif;
```

`ui/typography.mjs`를 단일 원천으로 삼고, `components/global-typography.jsx`의 GlobalTypography를 App Router Root Layout에 1회 마운트한다. 전역 토큰 `--hanbom-font-family`로 제목·본문·폼·버튼·URL·Tailwind sans/serif/mono 유틸리티를 통일한다. 모든 글자에 적용하라는 요구에 따라 HTML 요소 및 의사 요소에 전역 font-family 강제 규칙을 적용하며, 기존 글자 크기와 굵기·배치 및 색상은 보존한다. SVG 아이콘의 path는 변경하지 않는다.

## 3. 공식 웹폰트 연결
Pretendard 공식 저장소 v1.3.9의 GOV 가변 다이나믹 서브셋을 버전 고정된 jsDelivr CSS로 불러온다. 가변 weight 45–920, font-display: swap, unicode-range 기반 120개 서브셋을 사용하는 공식 정의다. 전체 약 5.4MB 단일 폰트 파일을 모든 페이지에 다운로드하는 방식 대신 필요한 글자 범위만 선택해 받는다. 새로운 npm 의존성이나 lockfile 변경은 없다. 외부 CSS에 필요한 CSP style-src만 jsDelivr로 제한하여 허용하며 기존 font-src 정책 및 API 보안 처리를 보존한다. 외부 CDN 장애 시 지정된 OS fallback stack이 사용된다.

- 공식 저장소: https://github.com/orioncactus/pretendard/tree/v1.3.9/packages/pretendard-gov
- CSS: https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-gov-dynamic-subset.min.css
- 라이선스: SIL Open Font License 1.1, NOTICE 갱신.

## 4. Fan Gallery 및 이미지 내부 텍스트
외부 컴포넌트 파일 `components/ui/fan-gallery.tsx`는 변경하지 않는다. Git blob 53ed67198557e6f8a5bda9f09f78ae7038267b12로 동일성 회귀 테스트를 추가한다. 갤러리의 serif 유틸리티는 전역 폰트 규칙으로 처리한다.

급식 이미지의 기존 SVG는 img로 사용되어 문서의 웹폰트가 자동 상속되지 않는다. 실제 문서 FontFaceSet으로 한글과 영문 메뉴 글자를 400/700 weight로 로드하고, 기존 카드 좌표 및 색상을 유지한 2배 해상도 Canvas PNG를 생성한다. 로딩 중 또는 폰트/Canvas 사용 실패 시 동일 스택이 지정된 SVG fallback과 접근 가능한 DOM 상세 정보를 유지한다. 그림 내부의 fallback은 브라우저의 시스템 글꼴로 표시될 수 있다. 카드 내용과 캡션 데이터·급식 API는 그대로 유지한다.

## 5. 테스트 및 배포 계획
기존 주아체 고정 테스트는 새 요구사항에 맞게 갱신한다. 정확한 폰트 스택, 전역 컴포넌트, Tailwind 토큰, 원본 컴포넌트 blob, Canvas 어댑터와 fallback을 자동 검사한다. 기존 24개 양 도메인 실응답 검사에서 SSR에 GOV 스타일시트/전역 컴포넌트가 포함되는지 확인한다. 프로덕션 배포 후 Browser Run에서 실제 computed font-family, FontFaceSet loaded 상태, 급식 Canvas 및 모든 페이지/폼을 검사하고 한봄 데이터 MCP 직접 호출을 검증한다. 실행 결과는 후속 기록에 추가한다.

GitHub REST API로 커밋하고 기존 Cloudflare Workers Builds를 사용한다. GitHub Actions는 사용하지 않는다.

## 6. 실제 구현 및 검증 기록

### 첫 배포

- 구현 커밋: [d4e4384](https://github.com/hslcrb/mcp-for-hanbom/commit/d4e4384c824568b749b829a651eb3518da6a55b1)
- Workers Builds ID: `fce39134-5b74-48e9-84f7-cc9e67993ca9`
- Node 테스트 105/105 통과, npm audit 0건, lockfile 472개 항목 정상.
- Next.js 컴파일 3.4초, TypeScript 검사 2.6초, OpenNext 번들 및 Worker 배포 성공.
- 프로덕션 Worker version: `ce70d40f-857d-4dbb-972c-d71765c3a7ed`, 트래픽 100%.
- 최초 배포 직후 실응답 검사: 21/24. data 호스트의 /, /neis, /universities에서 새로운 GOV 스타일시트 마커가 보이지 않아 실패 처리했다. 나머지 API 및 MCP 검사와 mcp 호스트의 모든 검사는 통과했다. 실제 원인이 Cloudflare 전파 지연이라고 확정할 수는 없지만, 곧이어 실시한 브라우저 재검사에서 동일한 경로가 정상화되어 일시적 배포 전파 문제에 부합했다.
- 마커가 보이지 않을 때만 최대 6회, 각 2.5초 간격으로 다시 조회하도록 스모크 테스트를 개선했다. 영구적인 불일치는 여전히 실패 처리한다. 코드와 테스트를 배포하지 않고 경고만 제거하는 방식은 사용하지 않았다.

### 실제 브라우저 결과

Cloudflare Browser Run Playwright로 두 호스트와 네 웹 경로를 모두 방문했다.

| 경로 | data 호스트 검사 요소 | mcp 호스트 검사 요소 | 실제 웹폰트 로딩 |
| --- | ---: | ---: | --- |
| / | 137 | 137 | 성공 |
| /neis | 31 | 31 | 성공 |
| /universities | 32 | 32 | 성공 |
| /mcp-setup | 25 | 25 | 성공 |
| 합계 | 225 | 225 | 8/8 |

모든 페이지 HTTP 200, 지정한 전체 computed font-family 스택 정확히 일치, 검사 대상 450개 UI 요소 불일치 0건. 각 페이지에서 한글/영문 샘플 FontFaceSet 6개가 loaded 상태였다. 고유 GOV CSS/폰트 요청 14개가 HTTP 200이었다. 주간 급식 5개 모두 Canvas PNG로 생성되고 naturalWidth가 존재함을 확인했으며, 갤러리 캡션도 같은 스택을 사용했다. 브라우저 JS pageerror 0건. 이는 검사된 요소와 글자 범위 기준이며 모든 특수 문자에 대해 해당 글꼴 자체의 글리프가 존재한다는 의미는 아니다. 필요할 때 OS fallback이 작동한다.

`scripts/browser-typography-smoke.mjs`에 동일한 검증을 재현할 수 있는 시나리오를 추가했다.

### 직접 MCP 검증

ChatGPT에 연결된 HANBOM Data MCP 플러그인에서 실제 도구를 직접 호출했다. 조회 시각: 2026-12-03 20:47 KST 전후(공지 RSS fetched_at 11:47:11 UTC).

| 도구 | 결과 |
| --- | --- |
| get_school_feed_status | count=55, partial=false, complete=true, failed_feeds=[] |
| get_school_notices (limit=2) | 전체 55건 중 2개 반환, isError=false |
| search_school_notices (query=학교, limit=2) | 검색 15건 중 2개 반환, isError=false |

설치된 플러그인이 노출하는 3개 도구를 검증했으며, 원격 MCP의 78개 도구 목록 및 초기화는 별도의 양 호스트 스모크 테스트로 확인한다. 78개 개별 실데이터 전수 호출은 수행하지 않는다. 인증키는 조회하거나 출력하지 않았다.

## 7. 후속 배포

전파 재시도 및 재현 가능한 브라우저 검사 추가 커밋의 빌드/운영 결과를 후속 실측에 기록한다.


### 최종 운영 검증 및 배포 기록

- 완료 시각: 2026-12-03 20:52:07 KST
- 구현 커밋: `d4e4384c824568b749b829a651eb3518da6a55b1`
- 전파 지연 대응 및 브라우저 검증 스크립트 커밋: `aa97f180fde1a88871bc68dca7f72d0358c4e45c`
- 최종 Cloudflare Workers Builds ID: `1760b35e-2f54-445c-a877-8fca797fee99` — success
- 운영 Worker version: `a5bab087-fbb1-419a-a332-af5baff65442` — 트래픽 100%
- 테스트: 105/105, npm audit 0건, 기존 lockfile 검증 통과
- 배포 후 HTTP·MCP 검사: 24/24, 실패 0건, 필수 Secret 경고 미발생
- 실제 브라우저: 두 호스트 8페이지, 검사된 450개 UI 요소 폰트 스택 일치, 급식 이미지 5개 생성 및 로드 성공
- 기존 급식 갤러리 Playwright 회귀 검사: 13/13, JS pageerror 0건, 1440px·390px 가로 넘침 없음
- Fan Gallery 원본 Git blob: `53ed67198557e6f8a5bda9f09f78ae7038267b12` — 변경 없음
- 최종 배포 직후 HANBOM Data MCP 플러그인 재호출: 공지 55건, partial=false, complete=true, failed_feeds=[], fetched_at=2026-12-03T11:52:29.763Z.

원격 MCP 78개 도구 목록과 초기화, 연결된 플러그인의 3개 도구를 검증했다. 78개 개별 실데이터 전수 호출은 이번 작업에 포함하지 않았다. 외부 CDN 장애 때는 지정한 시스템 폰트 fallback이 사용된다. 최초 배포 후 검사에서는 새 마커가 아직 나타나지 않은 3개 경로가 실패했으며, 후속 커밋과 최종 배포에서 24개 전체 검사가 성공했다. 문서 기록은 별도 GitHub REST 커밋으로 남긴다.
