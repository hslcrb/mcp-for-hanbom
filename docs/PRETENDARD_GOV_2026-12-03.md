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
