# 2026-12-03 개발기 | HTML에서 Next.js로, 한봄 데이터의 웹 구조 전환

> 상태: 구현·운영 배포 및 대표 API·브라우저 실조작 검증 완료. 의존성 재현성·Secret 경고·보안 감사 보수 내역은 11절 참조. 대학알리미 전체 실데이터 및 모든 78개 MCP 호출은 미실행.
> 구현 커밋: [`d77706cd322e4eca43e6453d75eff2a1414cf68c`](https://github.com/hslcrb/mcp-for-hanbom/commit/d77706cd322e4eca43e6453d75eff2a1414cf68c)

## 1. 개발의 출발점

기존 한봄 데이터의 나이스 화면에서 일주일 급식 정보는 날짜별 텍스트 카드의 2열 그리드로 표시되었다. 데이터 조회 자체는 이미 구현되어 있었으나, 21st.dev의 React 컴포넌트를 그대로 활용하려면 HTML 문자열과 명령형 DOM 조작을 중심으로 구성한 프런트엔드에 별도의 통합 계층이 필요했다.

첫 요청은 급식 결과 영역을 sajad의 [Fan Gallery](https://21st.dev/@sajad/components/fan-gallery)로 바꾸되 컴포넌트 내부에는 일체의 수정도 가하지 않고 배치만 맞추는 것이었다. 이어서 사용자는 웹 전체를 Next.js 동적 구조로 전환할 것을 지시했다. 따라서 단일 갤러리를 임시로 마운트하는 접근 대신 전체 브라우저 화면의 런타임을 교체하는 방향으로 범위를 확장했다.

목표는 새로운 화면을 도입하면서도 이미 운영 중인 공개 RSS, NEIS, 대학알리미, MCP 서비스의 주소와 데이터 계약을 보존하는 것이다.

## 2. 변경 전후 구조

| 구분 | 변경 전 | 변경 후 |
| --- | --- | --- |
| 웹 페이지 | Worker에서 HTML 문자열 생성 | Next.js App Router, 요청 시 동적 SSR |
| 상호작용 | 인라인 JavaScript, DOM 이벤트·직접 조작 | React 상태와 컴포넌트 |
| 화면 스타일 | 기존 사이트 CSS 모듈 | 기존 CSS 토큰 재사용 + Tailwind CSS 4 |
| 급식 목록 | 날짜별 2열 카드 | 원본 Fan Gallery와 외부 데이터 어댑터 |
| 배포 런타임 | Wrangler로 Worker 배포 | OpenNext Cloudflare로 Next.js 빌드 후 Worker 배포 |
| REST 및 MCP | 기존 Worker 핸들러 | 동일 핸들러로 직접 분기 |

```mermaid
flowchart TD
    A[브라우저 또는 MCP 클라이언트] --> B[Cloudflare Worker: worker-next.mjs]
    B -->|웹 페이지와 Next 리소스| C[OpenNext / Next.js App Router]
    B -->|REST, MCP, health, 로고| D[기존 worker.mjs]
    C -->|동일 출처 REST 조회| D
    D --> E[학교 RSS]
    D --> F[NEIS]
    D --> G[대학알리미]
```

Next.js 16.4.6, React 19, Tailwind CSS 4, Motion, OpenNext Cloudflare 1.20.19를 사용한다. `worker-next.mjs`가 기존 Worker와 OpenNext 사이의 진입점 역할을 맡는다. 이전 HTML 렌더러와 API 구현은 삭제하지 않고 기존 회귀 테스트 및 롤백 참고용으로 유지한다.

## 3. 화면별 전환

| 경로 | 새 페이지 | 주요 기능 |
| --- | --- | --- |
| `/` | `app/page.jsx` | RSS 82개 게시판, 23개 상위 메뉴, 하위 분류, 비동기 조회 및 오류 표시 |
| `/neis` | `app/neis/page.jsx` | 오늘 요약, 급식, 학사일정, 시간표, 학교정보, 조회 조건 |
| `/universities` | `app/universities/page.jsx` | 대학별·지역별 교육여건 조회, 필드별 결과 |
| `/mcp-setup` | `app/mcp-setup/page.jsx` | 연결 정보, 클립보드 복사, ChatGPT·Claude 등록 가이드 |

모든 웹 페이지는 `dynamic = "force-dynamic"`으로 지정했다. 서버가 요청에 따라 화면을 렌더링하고, 브라우저의 React 컴포넌트가 조회 상태와 사용자 입력을 관리한다. 기존 서버 API를 비동기로 호출하며, 서버 측 API 키를 클라이언트에 전달하지 않는다.

공통 레이아웃에서는 기존 사이트의 CSS 토큰과 테마 부트스트랩을 재사용한다. 시스템·라이트·다크 테마와 공통 링크 컴포넌트를 새 React 구조에 연결했다.

## 4. Fan Gallery 통합

### 원본 보존

- 출처: sajad / 21st.dev, 컴포넌트 ID 46735.
- 원본 경로: `components/ui/fan-gallery.tsx`.
- 저장 후 21st.dev MCP의 `componentCode`와 GitHub 파일 내용을 다시 비교했으며 문자열이 완전히 일치했다.
- 원본 파일의 Git blob SHA: `53ed67198557e6f8a5bda9f09f78ae7038267b12`.
- 저작자와 출처를 NOTICE에 기록했다. 원본의 별도 이용 조건은 계속 적용된다.

### 외부 어댑터

Fan Gallery의 원본 입력 타입은 `src`, `label`, `tags`로 구성되어 있다. NEIS 급식 API에는 음식 사진이 없으므로 가상의 음식 사진을 실제 급식으로 표시하지 않는다. 대신 `lib/meal-gallery.mjs`에서 실제 날짜, 급식 구분, 메뉴, 열량을 SVG 이미지와 캡션 데이터로 변환한다. XML 특수문자는 이스케이프하고, 긴 메뉴의 카드 내 축약분은 캡션과 상세 영역에서 원문을 확인할 수 있도록 한다.

`components/meal-gallery.jsx`는 결과가 없는 경우 빈 상태를 표시하고, 결과가 있으면 갤러리를 마운트한다. 영양정보·원산지·전체 메뉴는 하단의 펼침형 상세 영역에 유지한다. 데이터 변경 시 갤러리 키를 변경하여 내부 상태를 초기화한다.

원본 회전·드래그·터치·방향키·화살표·밝은 배경은 변경하지 않았다. 다음 두 결정은 외부 연결 계층에서 내렸다.

- `interval={0}`: 사용자가 식단을 충분히 읽도록 자동 넘김을 중지한다.
- 외부 래퍼: 갤러리 폭을 뷰포트에 맞추고 원본의 흰색 섹션을 기존 화면 안에 배치한다.

이 결정들은 원본 컴포넌트 수정이 아니며, 실제 화면의 사용성에 따라 공개 props 또는 외부 배치에서 조정할 수 있다.

## 5. 호환성과 보안

`lib/worker-routing.mjs`는 `/api/*`, `/mcp`, `/health`, `/assets/logos/*` 요청을 기존 Worker 핸들러로 전달한다. `/index.html`은 새 홈페이지로 내부 전달한다. 개발 서버에서도 Route Handler를 통해 기존 API를 재사용하도록 구성했다.

기존 두 Custom Domain, MCP 연결 주소, REST 경로, API 입력 검증, 학교 RSS 수집 및 비식별 처리 로직은 이번 구현 커밋에서 변경하지 않았다. API 경로에는 기존 헤더를 적용하고, Next.js 웹에는 같은 출처의 JS/CSS, 인라인 부트스트랩 및 SVG data URL에 필요한 CSP를 구성했다.

## 6. 구현 기록

| 항목 | 실측 |
| --- | --- |
| 구현 커밋 | `d77706cd322e4eca43e6453d75eff2a1414cf68c` |
| 이전 정상 소스 커밋 | `277585a11f3affa15b0999f1ac63df59267b4a7b` |
| 변경 파일 | 33개 |
| 추가 / 삭제 | +658 / -7줄 |
| 저장 방식 | GitHub REST Git Data API, 단일 tree/commit, main ref 갱신 |
| GitHub Actions | 미사용 |

주요 파일: `app/`, `components/`, `lib/meal-gallery.mjs`, `lib/worker-routing.mjs`, `worker-next.mjs`, `open-next.config.ts`, `next.config.mjs`, `wrangler.jsonc`, `test/next-migration.test.mjs`.

## 7. 빌드와 프로덕션 배포

Cloudflare Workers Builds가 구현 커밋의 push를 감지하여 기존 `npm run check`와 `npm run deploy` 명령을 실행했다. Cloudflare API 및 빌드 로그를 재조회해 다음 결과를 확인했다.

| 검증 항목 | 실측 결과 |
| --- | --- |
| Workers Builds ID | `c9a2b78b-ca34-4d28-ae85-67bf4d9f1354` |
| 빌드 소스 | 구현 커밋과 일치 |
| 빌드 종료 | 2026-12-03 19:59:16 KST |
| 빌드 결과 | stopped / success |
| Node 테스트 | 102개 실행, 102개 통과, 0개 실패 |
| Next.js 컴파일 | 성공 (7.7초) |
| TypeScript 검사 | 성공 (2.9초) |
| App Router 빌드 | 4개 웹 페이지 모두 Dynamic 표시 |
| OpenNext 번들 | 생성 성공 |
| 배포 버전 | `26fe684b-9532-4749-b921-3434de5d22aa` |
| 해당 버전 트래픽 | 100% |
| Custom Domains | data.hanbom.rhee.life 및 mcp.hanbom.rhee.life |
| Worker Secrets | 필수 NEIS 및 대학알리미 키 이름이 배포 후 목록에 존재함을 확인 (값 미조회) |

OpenNext 배포 로그에는 Worker 업로드 크기 5593.65 KiB, gzip 1196.14 KiB 및 시작 시간 15ms가 표시되었다. 이는 빌드/배포 측정치이며 브라우저 체감 속도나 실제 요청 지연 시간 측정값은 아니다.

## 8. 한계, 기술 부채 및 후속 검증

**배포 성공과 사용자 경험 검증을 구분한다.** 이번 작업 환경에서 로컬 npm 의존성 설치 및 직접 브라우저 조작 검증을 수행하지 못했다. 자동 테스트와 Next.js 빌드가 성공했어도 갤러리의 시각적 배치, 실데이터 조회, 모바일 드래그, 키보드 이동의 실제 동작을 확인했다는 뜻은 아니다.

빌드 로그의 `Missing required secrets` 경고는 빌드 환경의 로컬 변수 검사에서 발생했다. 배포 후 Cloudflare Secrets 목록에는 `NEIS_API_KEY`와 `UNIVERSITY_INFO_API_KEY`가 남아 있음을 확인했다. 키 값의 유효성과 실제 상류 데이터 응답은 별도로 검증해야 한다. 또한 lockfile이 없어 의존성·빌드 캐시 업로드가 생략되었다. 빌드 재현성을 위해 lockfile 도입을 검토할 필요가 있다.

- [x] 네 화면의 Next.js 동적 라우트 구현
- [x] Fan Gallery 원본 일치 검증
- [x] 기존·신규 Node 테스트 통과
- [x] Cloudflare 빌드 및 프로덕션 배포 성공
- [x] 두 도메인의 배포 후 웹·REST·MCP 대표 실응답 스모크 테스트 (24/24, 11.2절)
- [x] 급식 조회 기간 변경, 빈 결과 fixture, 상세 정보 열기, 드래그 및 키보드 조작 (11.2~11.3절)
- [x] 모바일·데스크톱 가로 넘침, 갤러리 조작 및 테마 저장 확인 (정밀 색상 대비 측정은 별도)
- [x] lockfile 도입 및 npm clean-install 확인 (11.1~11.2절)

## 9. 롤백

문제가 발견되면 이전 정상 Worker 버전으로 복원하거나 구현 커밋을 revert하는 새 커밋을 main에 반영한다. 기존 Worker API 및 HTML 렌더러를 유지했으므로 별도 데이터 이전은 필요하지 않다. 롤백 시 두 도메인과 Secrets가 보존되었는지 함께 점검한다.

## 10. 정리

이번 변경은 급식의 시각적 표현을 개선하는 요구에서 출발하여 웹 런타임 전체의 현대화로 이어졌다. 기존 데이터 수집과 공개 프로토콜을 새로 작성하지 않고 브라우저 UI와 서버 데이터 계층 사이의 경계를 유지했다. 이후 React 컴포넌트 도입은 독립적인 화면 구성 작업으로 진행할 수 있다. 현 단계의 완료 범위는 소스 구현, 자동 검사, 빌드 및 배포이며, 실제 사용성 검증 결과는 후속 기록으로 남겨야 한다.

## 참고

- [21st.dev Fan Gallery](https://21st.dev/@sajad/components/fan-gallery)
- [OpenNext custom Worker](https://opennext.js.org/cloudflare/howtos/custom-worker)
- [OpenNext Cloudflare 시작 가이드](https://opennext.js.org/cloudflare/get-started)
- [배포 운영 문서](DEPLOYMENT.md)
- [이전 MCP 도메인 개발기](MCP_DOMAIN_ALIAS_2026-12-03.md)

## 11. 기술 부채 해소 작업 (후속)

- 빌드 환경의 로컬 Secret 경고를 운영 키 복제 없이 해결하기 위해 동적 페이지 전용 Wrangler 배포 경로를 도입한다. `secrets.required`는 유지하며 캐시 바인딩이 추가되면 배포 스크립트가 중단되어 재검토를 요구한다.
- npm 레지스트리 접근이 가능한 Workers Builds에서 npm 자체의 lockfile 생성 기능으로 최초 lockfile을 생성하고, 공개 패키지 메타데이터만 회수한다. 부트스트랩 스크립트는 회수 직후 제거한다.
- 배포 후 두 호스트에서 Next.js SSR/정적 스크립트, Secret 설정 상태, 대표 NEIS/RSS 실데이터, MCP 초기화/도구 목록을 검사하는 재현 가능한 스모크 테스트를 추가한다.
- 테마 초기화 경합과 NEIS 조회 전환 시 이전 응답 표시 문제를 보완한다. Fan Gallery 원본 TSX는 변경하지 않는다.
- 이 단계의 실제 빌드 및 실응답 검증 결과는 후속 커밋에 추가한다.

### 11.1 npm lockfile 확정

Cloudflare Workers Builds의 네트워크에서 빈 임시 디렉터리에 실제 package.json을 복사한 후 npm install --package-lock-only --ignore-scripts --no-audit --no-fund 명령으로 lockfile v3를 생성했다. 플랫폼별 optional dependency를 기존 node_modules 설치 상태로부터 역산하지 않았다. 공개 npm 레지스트리 URL만 허용했으며 빌드 로그의 분할 base64에서 복원 후 원본 SHA-256과 길이를 비교했다.

- 생성 빌드: `88c6cefb-bfd7-4f5a-8ec2-331fa787fd6b`
- 크기: 247,476 bytes / packages 항목 472개 (루트 포함)
- SHA-256: `22296b1444a08267930e3e18cba3719f27dad617d3493737f7d9841079665a57`
- Git blob: `553f647f9bdba494a6c4cc23dc59fdda3832a2b0`

최초 생성 전용 스크립트를 삭제하고, npm ci를 지원하는 재현 가능한 설치 절차와 package.json/lockfile 일치·integrity 검사 스크립트를 도입했다. .node-version에 운영 빌드의 Node 24.22.1을 기록했다. 빌드 및 배포 명령의 telemetry 비활성화는 비밀값과 무관한 환경변수로 설정한다. 실제 npm ci 및 배포 결과는 검증 후 별도 기록한다.

### 11.2 운영 배포 및 브라우저 실측

| 항목 | 결과 |
| --- | --- |
| 보수 커밋 | `b8271e129b96d2b8bd1c79cde959ab0835687e3b` |
| lockfile 커밋 | `a155aa240722956ab8975fdce04229644df9d2ea` |
| lockfile 적용 빌드 | `124f06d1-8217-4859-9442-923d3deb4ff1` / success |
| 빌드 종료 | 2026-12-03 20:20:18 KST |
| Node/npm | 24.22.1 / 10.9.2 |
| 설치 | npm clean-install (npm ci), 성공 |
| lock 검사 | LOCK_OK, 472개 항목 |
| 자동 테스트 | 102/102 통과 |
| 실제 배포 버전 | `d9bcfd4b-40b8-4fd0-88cf-c3796abe6458`, 트래픽 100% |
| 기존 Secret 경고 | 두 보수 빌드에서 미발생 |
| 운영 Secret | 두 필수 키 및 학교 코드 Secret 이름 유지 (값 미조회) |
| 배포 후 실응답 | 두 도메인 각 12개, 총 24/24 통과 |
| 의존성·빌드 캐시 | 두 캐시 업로드 성공 |

Secret은 빌드 환경에 복제하지 않았다. 현재 전체 페이지가 동적이며 R2/KV/D1/DO/queue 캐시 바인딩을 쓰지 않으므로 OpenNext 캐시 준비를 생략한 Wrangler 직접 배포를 적용했다. `secrets.required`를 그대로 유지했고 양쪽 status API에서 key_configured=true를 확인했다. NEIS 당일 급식 응답 각각 1건, 대표 RSS 공지 각 1건, MCP 초기화 및 78개 고유 도구 목록도 확인했다. 대학알리미는 키 설정 상태를 검증했으나 공식 학교 ID/지역 코드가 필요한 유료·제한 쿼터 실데이터 조회 전체를 실행한 것은 아니다.

Cloudflare Browser Run의 Playwright로 실제 운영 페이지를 검증했다. 1440px 화면에서 주간 급식 5개가 표시됐고, 다음 화살표(12월 2일→3일), 방향키, 마우스 드래그, 영양·원산지 상세 펼치기가 동작했다. 데스크톱 문서 폭 1440px, 390px 모바일 뷰포트의 문서 폭 390px/갤러리 폭 366px로 가로 넘침이 없었다. 모바일 버튼 표시와 다크 모드 변경 및 새로고침 후 유지도 확인했고 해당 브라우저 실행에서 JS pageerror는 0건이었다. 최초 Browser Run 호출의 422 및 429 오류는 재시도로 해결했다. 빈 데이터 및 조회 조건 변화는 별도로 검증한다.

새 npm clean-install 과정에서 7개 취약점(중간 3, 높음 4)과 node-domexception 1.0.0 deprecated 경고가 관측되었다. 원인별 감사 정보를 확보하고 강제 major 업그레이드를 하지 않는 후보 lockfile을 별도 임시 디렉터리에서 생성해 검토한다. 현재 보안 감사 결과를 무결성 검사 통과와 혼동하지 않는다.

### 11.3 보안 감사 원인별 분석

npm 감사의 7개 항목은 두 실제 advisory와 그 종속 관계로 집계된 메타 취약점이었다.

| 실제 취약점 | 설치 버전 | 감사상 안전한 첫 버전 | 경로 |
| --- | --- | --- | --- |
| [GHSA-6jpm-p5cq-9q44](https://github.com/advisories/GHSA-6jpm-p5cq-9q44) / Terser sourcemap sourcesContent 노출 (moderate) | 5.46.0 | 5.51.3 | OpenNext → @node-minify/terser → terser |
| [GHSA-37g9-w4hg-h9qr](https://github.com/advisories/GHSA-37g9-w4hg-h9qr) / ws 메모리 고갈 DoS (high) | 8.21.0 | 8.23.0 | Wrangler → Miniflare → ws |

npm이 제시한 강제 변경은 OpenNext Cloudflare 0.2.1 및 Wrangler 3.107.3으로의 큰 버전 하향이므로 사용하지 않는다. 대신 해당 상위 패키지에 한정한 npm overrides로 두 보안 패치 버전을 지정하는 후보를 임시 디렉터리에서 생성한다. 감사가 0건일 때만 후보 lockfile을 회수하여 검증 후 실제 manifest와 lockfile에 함께 반영한다. 실행 결과가 확인되기 전에는 취약점 해결로 표시하지 않는다.

추가 브라우저 검증: 두 번째 MCP 호스트의 390px 뷰포트에서 실데이터 주간 5건 → 선택 날짜 1건 전환, 가로 넘침 없음, 학교정보 탭으로 이동 시 갤러리 제거 확인. 별도 Playwright 네트워크 fixture(실데이터로 오인하지 않도록 명시)로 빈 급식 결과에서 빈 상태가 나타나고 갤러리가 마운트되지 않음을 확인했다. 브라우저 pageerror 0건.

### 11.4 보안 패치 lockfile 확정

후보 생성 빌드 `7749df05-c864-455a-bb04-9a4f78e6c015`에서 npm 감사 7 → 0건을 확인했다. npm이 생성한 후보 lockfile의 110개 로그 조각을 복원하고 SHA-256을 대조했다. 이전 lockfile과 비교한 결과 packages 항목에서 바뀐 것은 terser와 ws 두 개뿐이다.

- 보안 패치 lockfile blob: `4054066508deb8d916c6e0a027c31c061562f963`
- SHA-256: `c05248cba534b84ec447abbef60d7c0feb7933fda27c55680107c763e5ab24d7`
- 247,476 bytes / 472개 항목
- @node-minify/terser 하위 terser 5.51.3, miniflare 하위 ws 8.23.0
- Next.js, OpenNext, Wrangler 버전 유지; 강제 하향 및 major 업그레이드 없음

후보 검증을 위한 임시 스크립트를 삭제했다. package.json의 overrides와 lockfile을 같은 커밋에서 반영하고, verify-lock에서 해당 버전을 추가 검증한다. 앞으로 npm run deploy는 npm audit JSON의 moderate/high/critical 항목이 존재하거나 감사 자체가 실패하면 배포 전에 중단된다. npm 버전은 packageManager에 10.9.2로 고정했다.

Cloudflare SDK 4.5.0 → formdata-node 4.4.1 → node-domexception 1.0.0의 upstream deprecated 경고는 별개의 유지보수 사안이다. 해당 패키지는 이번 npm audit에서 취약점으로 집계되지 않았으며, 경고만 숨기기 위해 검증되지 않은 major 교체는 하지 않는다. 상위 SDK의 공식 전환이 나오면 다시 검토한다.

브라우저 회귀 검증을 재현할 수 있도록 scripts/browser-neis-smoke.mjs에 Browser Run Playwright 시나리오를 추가했다. 실제 급식 데이터 및 명시적인 빈 응답 fixture를 구분한다. 방학 기간 주간 데이터가 비어 있으면 실데이터 조작 검증을 수업일에 다시 수행해야 한다. Fan Gallery 원본 blob은 최초와 동일함을 재확인했다.

최종 보안 패치 커밋의 npm clean-install, 배포 전 감사 게이트 및 운영 실응답은 다음 실측 기록에서 확인한다.


### 11.5 최종 프로덕션 검증 및 종료 기록

**2026-12-03 20:29:59 KST**, 보안 패치 구현 커밋의 Workers Builds가 성공 상태로 종료되었다.

| 항목 | 최종 실측 |
| --- | --- |
| 보안 패치 구현 커밋 | [`48a974e5b91ea3ba8efaef33c4b79f70cd18a3cb`](https://github.com/hslcrb/mcp-for-hanbom/commit/48a974e5b91ea3ba8efaef33c4b79f70cd18a3cb) |
| Workers Builds ID | `f87ebaf4-b201-4b67-ad14-4c371c59641d` |
| 빌드 상태 | stopped / success |
| npm clean-install | 성공, found 0 vulnerabilities |
| lockfile 검사 | LOCK_OK, v3 / 472개 항목 |
| Node 회귀 테스트 | 102/102, 실패 0 |
| 배포 전 보안 게이트 | info 0, low 0, moderate 0, high 0, critical 0 |
| Next.js / TypeScript / OpenNext | 성공 |
| 운영 Worker version | `f958beca-424e-4b90-aab0-31ec80c3c0f4` |
| 배포 비율 | 100% |
| 배포 후 HTTP/MCP | 24/24, 실패 0 |
| 브라우저 회귀 시나리오 | 13/13, pageerror 0 (최종 배포 후 재실행) |
| 필수 Secret 경고 | 0건 |
| 운영 Secret | 기존 5개 이름 보존 (값 미조회) |
| 의존성 및 빌드 캐시 | 업로드 성공 |

브라우저 회귀 스크립트 자체를 GitHub에서 읽어 Cloudflare Browser Run의 Playwright로 실행했다. 데스크톱 1440px과 모바일 390px에서 문서 너비가 뷰포트와 정확히 일치했다. 실데이터 주간 급식 5건, 다음 카드·방향키·드래그, 상세 펼치기, 다크 테마 및 지속성, 두 번째 도메인의 일간 조회 및 학교정보 탭을 확인했다. 빈 식단 결과는 명시적인 fixture로 검증했다.

캐시와 관련하여, 이전 동일 lockfile의 후보 검증 빌드 `7749df05-c864-455a-bb04-9a4f78e6c015`에서는 의존성 및 빌드 캐시 복원 성공, Next.js 컴파일 3.0초 및 캐시 업로드 성공을 확인했다. 새 보안 패치 lockfile을 사용하는 첫 빌드에서는 Next.js가 cold-cache 경고를 표시했으나 두 캐시를 다시 정상 업로드했다. 이는 최초의 lockfile 부재로 인한 지속적 캐시 실패와 구분한다.

#### 완료 범위 및 유지보수 항목

- [x] 필수 운영 Secret 유지 및 로컬 검사 경고 제거
- [x] 실제 npm lockfile 생성, Node/npm 도구 버전 고정, npm ci 성공 및 무결성 검사
- [x] npm audit 7 → 0 및 배포 전 moderate 이상 차단
- [x] 기존 102개 테스트, 대표 운영 24개 검사, 브라우저 회귀 13개 검사
- [x] 두 도메인 및 Fan Gallery 원본 유지
- [x] 개발기, README, CHANGELOG, 운영 안내 갱신
- [ ] upstream node-domexception deprecated 경고: 상위 패키지의 호환 가능한 전환 대기. 취약점 0은 현재 감사 데이터 기준이며 모든 미래 취약점 부재를 의미하지 않는다.
- [ ] 대학알리미 공식 코드 기반 실데이터 전체와 78개 MCP 도구 전수 호출: 이번 대표 검증의 범위 밖. 실제 학교 ID와 학교구분 코드가 확인되면 제한된 조회 한도 안에서 별도 실행한다.
- [ ] 시각적 색상 대비 정밀 측정 및 실제 모바일 기기의 터치 조작: 브라우저 뷰포트/마우스 시험과 별개로 필요 시 추가 검증한다.

최종 문서 기록은 소스 기능을 변경하지 않는 별도 GitHub REST 커밋으로 저장한다. GitHub Actions는 사용하지 않았다.
