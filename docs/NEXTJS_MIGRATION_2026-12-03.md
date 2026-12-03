# 2026-12-03 Next.js 동적 UI 전환

## 요청
NEIS 급식 목록을 sajad의 [Fan Gallery](https://21st.dev/@sajad/components/fan-gallery) 원본 컴포넌트로 배치하고, 이어서 웹 전체를 Next.js 동적 구조로 전환한다. 컴포넌트 내부 코드는 수정하지 않는다.

## 아키텍처
- Next.js 16.4.6 App Router, React 19, Tailwind CSS 4, Motion, OpenNext Cloudflare 1.20.19.
- /, /neis, /universities, /mcp-setup은 force-dynamic SSR 페이지와 React 상태 기반 화면으로 전환한다. 기존 CSS 디자인 토큰을 재사용한다.
- worker-next.mjs는 /api/*, /mcp, /health, /assets/logos/*만 기존 worker.mjs로 전달한다. 기존 MCP REST 구현, 데이터 검증, Cloudflare Secrets 및 두 도메인은 그대로 둔다. 기존 HTML 렌더러는 회귀 테스트와 롤백 참고용으로 유지하며 정상 웹 요청에는 사용하지 않는다.
- /index.html은 새 / 화면으로 내부 전달한다. Next.js 개발 서버용 Route Handler도 기존 API를 재사용한다.
- Fan Gallery 원본 TSX는 components/ui/fan-gallery.tsx에 21st.dev MCP 응답 그대로 저장한다. 기존 급식 카드 격자는 대체하고 viewport에 맞춰 외부 래퍼에서 폭만 정한다.
- NEIS는 사진을 제공하지 않으므로 실제 식단·날짜를 안전하게 이스케이프한 SVG 카드로 변환한다. 모든 메뉴와 열량은 캡션 태그 및 펼칠 수 있는 상세 정보에 보존된다. 영양·원산지도 상세 정보에 보존한다.
- 원본 갤러리의 밝은 배경·회전·드래그·키보드·화살표는 그대로 사용한다. 식단 읽기를 위해 공개 interval prop을 0으로 지정해 자동 넘김만 끈다. 원본 내부를 덮어쓰지 않는다. 빈 응답에는 갤러리를 마운트하지 않는다.
- 기존 CSP 정책을 API에 그대로 유지하고 Next 페이지는 동일 출처 스크립트·인라인 부트스트랩·SVG data URL만 추가 허용한다.
- GitHub Actions를 사용하지 않는다. 기존 Workers Builds의 npm run check와 npm run deploy 진입점은 유지하고 deploy에서 OpenNext 빌드와 배포를 수행한다.

## 검증
기존 API 및 MCP 회귀 테스트와 새 라우팅/식단 변환 테스트를 npm run check로 실행한다. 로컬 작업 컨테이너에서 npm/GitHub DNS 접근이 불가능했으므로 로컬 의존성 설치 및 브라우저 빌드 검증은 수행하지 못했다. 실제 Workers Builds 성공, 배포 버전 및 두 도메인의 HTTP 응답 확인이 필요하다.

## 롤백
Cloudflare 이전 정상 Worker 배포 버전을 복원하고 필요 시 이 변경 커밋을 revert한다. 기존 worker.mjs 및 API 구현을 변경하지 않았으며 도메인/Secrets를 삭제하거나 교체하지 않았다.

## 참고
- https://opennext.js.org/cloudflare/howtos/custom-worker
- https://opennext.js.org/cloudflare/get-started
