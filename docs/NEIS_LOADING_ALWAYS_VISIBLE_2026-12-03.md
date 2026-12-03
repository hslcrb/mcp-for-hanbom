# 2026-12-03 개발기 | 즉시 렌더되는 나이스 UI, 항상 표시되는 급식 메뉴 및 텍스트 모션

## 1. 요구사항과 원인

사용자가 공식 급식 사진이 정상적으로 표시된다고 확인한 뒤 다음 개선을 요청했다.

- 조회 중이라는 상태와 관계없이 결과 영역의 형태를 먼저 렌더링한다. 로딩 모션을 제공한다.
- 사진이 로드되면 사진 없는 카드와 동일한 메뉴 목록을 사진의 50% 검정 오버레이 위에 기본 표시한다.
- 개별 텍스트의 기존 가변 웹폰트 굵기 모션을 범용 구성요소로 분리하고 동시에 글자 크기도 확대한다.
- 카드 내부 스크롤을 없애고 모든 메뉴 글자를 읽을 수 있게 한다.
- 개발기를 업데이트하고 기존 한봄고 고정, 공식 사진 조회, 난색 그라데이션, 중앙 정렬 캐러셀을 유지한다.

직전 구현에서는 NeisDashboard가 loading이면 결과 전체를 단일 '조회 중입니다.' 블록으로 대체했다. MealPoster는 사진 성공 시 reveal=false로 메뉴를 숨기고 포인터/포커스/탭으로만 공개했다. 또한 메뉴 영역의 overflow-y:auto와 카드 고정 비율은 긴 메뉴에서 내부 스크롤을 만들었다. HoverText는 MealPoster 내부 선언이어서 다른 컴포넌트에서 직접 재사용하기 어려웠다.

## 2. 구성요소 분리

| 파일 | 책임 |
| --- | --- |
| components/ui/hover-text.jsx | 범용 텍스트 굵기/크기 마이크로인터랙션, 기본 760 weight 및 1.06 scale |
| components/ui/loading-skeleton.jsx | SkeletonLine, LoadingIndicator |
| lib/neis-dashboard-state.mjs | 현재 요청과 응답의 일치 여부, 재조회 데이터 유지, 일/주/월 placeholder 날짜 |
| components/neis-dashboard.jsx | API 호출, 상태 제어, 통합 요약/카테고리별 skeleton 및 오류 UI |
| components/meal-gallery.jsx | 같은 CenteredCarousel에서 skeleton 또는 실제 MealPoster 항목 렌더 |
| components/meal-poster.jsx | 항상 표시되는 식단, 이미지 상태 및 독립 포스터 skeleton |
| app/globals.css | 공통 모션, 로딩 표현, 높이 가변 레이아웃과 warm palette |

## 3. 요청 상태와 첫 화면

SSR부터 기존 헤더/필터/주간 내비게이션 및 결과의 형태를 렌더한다. 오늘 요약은 3개 통계 카드, 5개 평일 급식 모형, 학사일정 skeleton, 시간표 안내(학년 미선택) 또는 시간표 skeleton을 표시한다. 급식 탭은 지정일 1개, 주간 월~금 5개, 월간 실제 평일 수의 모형을 계산한다. 실제 급식 운영 여부와 사진을 추정하지 않으며, 날짜만 표시하고 메뉴는 shimmer 막대로 표시한다. 서버 응답이 도착하면 실제 데이터 건수로 자연스럽게 교체된다.

요청 URL이 동일한 재조회는 기존 데이터를 유지하고 상태 행의 spinner만 표시한다. 다른 날짜/필터 요청에서는 이전 주 데이터를 잘못된 날짜로 표시하지 않고 새로운 skeleton을 사용한다. AbortController와 현재 요청 참조를 유지해 늦은 응답이 뒤의 요청을 덮지 않도록 한다. 최초 조회 실패는 명확한 오류 상태를 표시하고 무한 로딩을 남기지 않는다. 동일 요청의 재조회 실패는 이전 성공 데이터와 실패 문구를 유지한다. 실제 0건은 skeleton이 아닌 정상적인 빈 결과로 표현한다.

Shimmer 1.35초, spinner .75초, 실제 카드 내용 등장 220ms. aria-busy, aria-live 및 aria-hidden skeleton을 사용한다. reduced-motion에서는 shimmer/spinner/진입 모션을 제거한다.

## 4. 사진 및 식단 레이어

사진 상태 pending/none/error/loaded에 관계없이 식단 목록을 항상 렌더한다. 기존 hovered/focused/expanded/reveal 상태와 숨은 메뉴, 가짜 공개 버튼을 제거한다. 사진 없음 또는 실패 상태는 흰 배경과 진한 문자, 사진 성공 상태는 object-fit:cover + 기존 검정 50% shade + 흰 문자 및 진한 text-shadow를 사용한다. 사진만 280ms 페이드 인하며, 사진 성공 때문에 메뉴를 숨기거나 다시 렌더하지 않는다. 날짜/대표 메뉴 및 부메뉴의 정렬은 동일하다. 공식 이미지 URL/CSP 및 출처, NEIS/API 계약은 변경하지 않는다.

## 5. 내부 스크롤 제거와 글자 가독성

고정 aspect-ratio 대신 카드 폭 × 450/307에 가까운 최소 높이를 사용한다. CSS grid의 상단 행은 minmax(min-content,1fr), footer는 auto, 트랙은 기존 flex align-items:stretch를 유지한다. 카드의 내용이 길어지면 그 줄을 수용하도록 카드와 트랙이 높아지고 나머지 카드도 동일한 높이로 맞춰진다. 메뉴는 overflow:visible과 줄바꿈을 사용하고 내부 세로 스크롤/line clamp를 제거한다. 카드의 overflow:clip은 둥근 테두리의 사진 및 모션을 자르는 용도이며 내부 스크롤 컨테이너를 만들지 않는다. 하단 그라데이션을 footer의 grid 행에 겹치고 위쪽 여백만큼 확장하여 길어진 메뉴가 색상 경계나 footer에 가려지지 않게 한다.

전역 스타일의 li 기본 굵기/크기/줄간격이 실제 급식 리스트의 값을 덮지 않도록 meal-poster-menu li에서 font:inherit를 사용한다. 단어 단위 줄바꿈과 긴 연속 문자열 overflow-wrap:anywhere를 적용한다. 카드 높이가 일정한 기존 시안과 달리 극단적으로 긴 식단에서는 카드 높이가 증가할 수 있다. 이는 메뉴 삭제나 내부 스크롤보다 가독성을 우선한 결정이다.

## 6. 가변 웹폰트 텍스트 모션

HoverText는 children 문자열, className, hoverWeight, hoverScale을 받는다. 실제 Pretendard GOV 전역 폰트를 상속하며 기본 hover weight 760, scale 1.06(+6%)를 함께 적용한다. 날짜는 hover weight 700으로 지정한다. 기본 폰트 굵기는 기존 메뉴 450, 제목 550, 날짜 430을 유지한다. 글자마다 font-weight 85ms 진입/125ms 복귀와 transform 120ms 진입/160ms 복귀, cubic-bezier(.16,1,.3,1)을 사용한다. 가상 요소에 최대 굵기 및 확대 글리프 크기를 예약하고 실제 텍스트는 transform으로 확대해 주변 줄의 위치 변화를 줄인다. 가상 요소는 visibility:hidden으로 실제 글자는 하나만 표시된다. 작은 화면의 긴 글자는 안전한 폭에서 줄바꿈한다. 포인터가 올라간 해당 문자열만 반응하며 드래그 중 확대를 억제하고 reduced-motion에서는 전환/확대를 제거한다. 확대율은 사용자 지정 수치가 없으므로 6%를 초기값으로 결정했다.

## 7. 검증 계획

기존 122개 테스트에 순수 상태 계산·날짜 skeleton·범용 모션·사진 항상 표시·가변 높이·초기 렌더 회귀를 추가한다. 운영 SSR 스모크는 새 페이지의 초기 skeleton과 aria-busy를 확인한다. Playwright 스크립트는 의도적으로 늦춘 초기 응답에서 5개 카드 모형과 통계 3개, spinner를 확인하고 실제 사진 성공/실패의 메뉴 가시성, weight 및 scale, 모바일 14개 식단 긴 카드의 내부 스크롤 미발생, reduced-motion을 검사하도록 변경한다.

본 시점에는 구현 커밋 전이며 신규 빌드와 실브라우저 검증 결과는 별도 기록한다. 브라우저 테스트를 실행하지 못했을 경우 기존 테스트 결과를 새 버전 결과로 재사용하지 않는다. 외부 글꼴 또는 사진 원본 실패 시 시스템 폰트/텍스트 대체가 유지된다. GitHub Actions 미사용, 기존 Cloudflare Workers Builds 및 REST API 흐름 유지.

## 8. 후속 UX 개편 — 하단 두 줄 고정과 자동 가로 스크롤

### 문제 및 요구사항
실제 화면에서 브로콜리건새우볶음., 닭갈비볶음밥/쌀밥처럼 긴 대표 메뉴가 두 줄로 꺾이면서 날짜까지 총 세 줄이 됐다. 제목 한 줄, 요일/일자 한 줄로 고정하고 기존 글자 크기와 자간을 줄이지 않는다. 기존 상세 메뉴의 세로 스크롤 금지 정책은 유지한다.

### 구현
- components/ui/auto-scroll-text.jsx: 기존 HoverText를 합성한 범용 단일 행 스크롤 컴포넌트. ResizeObserver, 글꼴 로딩 및 실제 scrollWidth/clientWidth 비교로 필요한 경우에만 움직인다.
- lib/inline-scroll.mjs: 거리, 이동 방향, 속도 및 가감속 보간을 순수 함수로 분리한다.
- components/meal-poster.jsx: 제목과 날짜를 각각 한 줄로 표시한다. 기존 상세 메뉴의 상시 노출, 가변 높이와 사진은 유지한다.
- components/ui/centered-carousel.jsx: 넘치는 텍스트에서 시작한 드래그와 외부 캐러셀 드래그를 분리한다.
- app/globals.css: 기존 제목 25~38px/550/-.055em, 날짜 24~36px/430/-.045em 및 모바일 30/28px 유지. 6% 확대와 가변 weight 전환 유지. 줄바꿈, 크기 축소, 자간 압축, 말줄임 없음. 넘치지 않으면 가운데 정렬하고 움직이지 않는다.
- 오버플로가 있는 경우 양옆 14px 투명 알파 마스크 및 숨은 스크롤바를 사용한다. 양쪽 여백을 두어 시작/끝 문자를 읽을 수 있게 하고 카드 자체의 그라데이션에는 영향을 주지 않는다.
- 1.6초 정지 → 초당 36px 기준으로 부드럽게 이동 → 1.6초 정지 → 반대 방향으로 반복. 양끝에서 가감속하며 순간적인 리셋이나 복제 텍스트를 사용하지 않는다.
- 포인터, 포커스, 조작 중, 비활성 탭 및 화면 밖에서 자동 이동을 중단한다. reduced-motion에서는 자동 이동하지 않는다. 수동 드래그, 트랙패드/터치, 방향키/Home/End 및 클릭/Space/Enter로 이동과 자동 이동 정지를 지원한다. 종료 시 observer, 이벤트, 프레임 및 타이머 정리.

### 검증 및 설계 결정
구현 전 거리/왕복 방향/보간의 직접 단언 5개를 통과했고, Node 테스트 4개 및 Playwright 검증 시나리오를 추가했다. 실제 운영 빌드와 브라우저 검증 결과는 별도 기록한다. 속도 36px/s, 대기 1.6초, 마스크 14px은 구체적 수치 지시가 없어 구현 기본값으로 정했다. 신규 의존성/GitHub Actions는 사용하지 않는다.
