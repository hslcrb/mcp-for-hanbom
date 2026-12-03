# 2026-12-03 개발기 | 난색 급식 포스터 캐러셀

## 1. 변경 계기와 레퍼런스
사용자가 제공한 두 장의 307×450 비율 카드 시안을 기준으로 재설계한다. 흰 상단, 둥근 모서리, 아래에서 강해지는 식욕을 돋우는 난색 그라데이션, 하단의 대표 메뉴와 요일·일자, 상단의 부메뉴 세로 목록이 핵심이다. 사진이 없거나 로딩 실패 시 상단 메뉴 텍스트가 보이고, 사진이 존재하면 카드 전체를 덮는 사진과 50% 검정 오버레이를 사용한다. 하단 그라데이션에 호버하면 부메뉴가 자연스럽게 나타나야 한다. 카드가 서로 겹치거나 중앙 하나만 강조되는 방식, 갤러리 제목·태그·페이지 표시·별도 영양/원산지 아코디언은 제거한다.

## 2. 변경 전 조사
- `components/meal-gallery.jsx`: SVG fallback, FontFaceSet 대기, Canvas PNG 변환, 원본 FanGallery 마운트 및 별도 details 렌더.
- `lib/meal-gallery.mjs`: 420×544 SVG와 2배 해상도 Canvas 카드, 28자 잘림, 고정 텍스트 좌표.
- `app/globals.css`: 갤러리 래퍼와 별도 상세 블록 스타일.
- `neis.mjs`: 공식 DDISH_NM을 문자열 배열 dishes로 전달하고 영양·원산지·열량을 반환한다. 현 공식 응답 매핑에는 사진 URL 및 대표 메뉴 필드가 없다.
- 전역 Pretendard GOV: `ui/typography.mjs`, `components/global-typography.jsx`, Root Layout. 전역 font-family는 변경하지 않는다.
- 변경 전 main HEAD: `6ae100c321f109050e797330942633dd82f054f2`. 원본 21st.dev Fan Gallery의 기존 blob 고정 테스트는 유지한다.

## 3. 구현 구조와 데이터 경계
`mealCard`는 출력 전용 view model로 title, dishes, sideDishes, weekday, day, full, mealType, photo, palette를 계산한다. React가 실제 DOM으로 문자열을 출력하므로 SVG XML 생성·Canvas 래스터화·데이터 URI·웹폰트 강제 로드 절차를 폐기한다. 메뉴는 잘라내지 않고 줄바꿈하며 길면 상단 목록을 내부 스크롤할 수 있다. 원본 배열은 수정하지 않는다.

`cleanDish`는 NFKC 정규화 후 괄호/대괄호의 숫자형 알레르기 표기(예: (5.6.10.13.), [9]) 및 양끝 장식 기호를 정규식으로 제거한다. 의미 있는 한글 괄호(예: (친환경))와 이름 내부 표현은 유지한다. 알레르기, 열량, 영양, 원산지 원본은 REST/MCP 응답에 남는다. 요청대로 카드 UI에서 별도의 상세 아코디언을 제거했으므로 알레르기 확인은 정식 API/학교 원문을 이용해야 한다.

대표 메뉴는 명시적 main_dish가 식단과 일치하면 우선하고, 그렇지 않으면 갈비·불고기·닭·돈가스·덮밥 등 대표 후보 패턴을 우선하며, 일반 반찬을 제외한 후보 또는 첫 메뉴로 대체한다. 이것은 공식 분류가 아닌 화면용 휴리스틱이다. 날짜는 UTC 기준 ISO 날짜 검증 및 한국어 요일 계산으로 서버/클라이언트 시간대 차이를 없앤다.

사진은 전달된 image_url/photo_url 또는 camelCase 대응 필드에서 HTTPS URL 또는 같은 출처 절대 경로만 허용한다. 현재 NEIS 응답에는 사진이 없으므로 운영 기본값은 텍스트 카드이다. 사진을 추정하거나 검색 이미지로 실제 급식을 가장하지 않는다. 별도 사진 출처/저작권 확보와 CSP 허용은 향후 통합 범위다.

## 4. 시각 설계
- 카드 비율 307:450, 폭 220–272px(모바일 220–260px), 모서리 24–34px.
- 흰 배경과 상단의 진한 글자는 사진 없는 시안의 가독성을 위한 중립색이다. **그라데이션 자체는 난색만** 사용한다.
- 순환 팔레트: 진홍 #b60000, 주홍 #b83b08, 황토빛 오렌지 #ad5a00, 토마토 #c13a23, 루비 #a71e39, 구운 오렌지 #a64a0c. 투명에서 해당 색으로만 전환하며 청색·회색·검정 그라데이션은 사용하지 않는다. 사진 검정 50% 오버레이는 별개 레이어다.
- 상단 8%~58% 영역에 메뉴를 왼쪽 정렬, 하단 35% 영역에 대표 메뉴와 요일/일자를 흰색으로 표시한다. 대표 메뉴·요일·숫자·상세 메뉴에 별도 font-size, font-weight, line-height, letter-spacing을 적용한다. font-family는 전역 GOV 토큰 그대로이다.
- 사진은 object-fit:cover, loading:lazy, decoding:async. 로딩 완료 전에는 텍스트, 오류 시 사진을 제거하고 텍스트 유지. 사진이 없을 때 의도적인 빈 상단은 사용하지 않는다.

## 5. 상호작용과 접근성
한 줄 Flex rail과 native overflow-x, scroll snap으로 카드를 나란히 모두 렌더한다. 화면 폭에 맞는 카드들은 동시에 보이며 넘치는 카드는 수평 스크롤한다. 모바일 터치 스크롤과 마우스 드래그(하단 버튼 제외), rail의 ArrowLeft/Right, Home/End를 지원한다. 하단 버튼 호버 또는 키보드 포커스/탭으로 상세 메뉴를 공개하며 Escape로 닫을 수 있다. 사진 없는 카드는 이미 모든 메뉴가 보이므로 별도 버튼을 만들지 않는다. aria-expanded, aria-hidden, 의미 있는 time 요소 및 prefers-reduced-motion 대응을 포함한다.

## 6. 변경 파일 및 검증
- `components/meal-gallery.jsx`, `lib/meal-gallery.mjs`, `app/globals.css`: 구현
- `test/meal-gallery.test.mjs`: 정규식, 날짜, 사진 URL, 원본 보존, 팔레트, DOM 계약
- `test/next-migration.test.mjs`, `test/typography.test.mjs`: 기존 Canvas/FanGallery 마운트 테스트를 실제 DOM 계약으로 갱신하되 원본 FanGallery blob 및 전역 GOV 회귀 검사는 유지
- `scripts/browser-neis-smoke.mjs`, `scripts/browser-typography-smoke.mjs`: 실 API, 합성 사진 성공/404, 호버, 키보드, 모바일 폭, DOM computed font, 테마/양 호스트 테스트 갱신
- `README.md`, `CHANGELOG.md`: 현행 구조 설명 갱신

커밋 전 동일 JavaScript 함수 본문을 대상으로 정규식 4개, 레퍼런스 카드, 정상 사진 URL, 비허용 스킴/프로토콜 상대 URL, 잘못된 날짜 및 빈 메뉴까지 총 10개 직접 단언을 실행하여 모두 통과했다. 실제 전체 Node 테스트, Next.js/OpenNext 빌드, 운영 브라우저 테스트는 이 기록 시점에 아직 실행 결과를 확보하지 못했다. Cloudflare Workers Builds가 main 변경을 감지하는 기존 배포 체계를 사용한다. GitHub Actions를 추가하거나 실행하지 않는다.

## 7. 범위와 남은 검증
공식 급식 사진의 실데이터 연계는 이번 UI 변경에 포함되지 않는다. 대표 메뉴 선택은 휴리스틱이므로 실제 식단별 조정 가능성이 있다. 작은 화면에서는 모든 날짜를 물리적으로 한 화면에 넣지 않고 수평 스크롤을 사용한다. 과거 개발기와 원본 외부 컴포넌트, API/MCP 프로토콜, 전역 GOV 폰트 설정을 유지한다. 빌드·브라우저·실배포의 성공 여부는 증거 확보 후 추가 기록한다.

## 8. 실측 배포·브라우저 검증 (2026-12-03 KST)

- 구현 커밋: `d6b33bad6b340fec113d69c65be8ea342fa01edc`.
- Cloudflare Workers Builds: `39c49e15-ee1d-4bef-a2f4-32bfbe0ef48e`, 최종 상태 stopped / success.
- Node 전체 회귀 테스트: **110/110**, 실패·건너뜀 0, 기존 105개에서 5개 추가. 테스트 실행 약 1.85초.
- 보안 감사: info/low/moderate/high/critical 모두 0. 기존 lockfile 및 도구 버전 유지.
- Next.js webpack 컴파일 성공(4.1초), TypeScript 검사 성공(3.2초), OpenNext 번들 생성 및 Worker 자산 업로드 성공.
- 배포된 Worker version: `bc7781b1-838e-47d7-bf6a-c6cc1f2c50e0`. 두 custom domain 정상 배포. 업로드 5319.63 KiB(gzip 1130.68 KiB), Worker startup 30ms.
- 배포 후 HTTP/NEIS/RSS/MCP 초기화 및 tools/list 등 양 호스트 실응답: **24/24**, 실패 0. 실제 조회일 급식 1건 반환(각 호스트), 필수 Secret 검증 성공. 78개 MCP 개별 도구 전체 호출을 의미하지 않는다.

### 실제 Playwright 브라우저 검증
Cloudflare Browser Run으로 `scripts/browser-neis-smoke.mjs`를 배포본에 실행했다. 실제 주간 급식 5건과 별도 제어된 8개 카드 fixture(사진 성공, 404 실패, 미제공)를 사용했다. 합성 사진은 실제 급식 사진이 아니다.

| 검증 | 결과 |
| --- | --- |
| 실제 급식 목록 / fixture 전체 카드 렌더 | 통과 (5개 / 8개) |
| 대표 메뉴·요일·날짜 및 숫자형 기호 정제 | 통과 |
| 사진 위 검정 50% computed background | 통과 |
| 사진 404 후 텍스트 fallback | 통과 |
| 사진 메뉴 기본 숨김 / 하단 호버 공개 / 호버 종료 숨김 | 통과 |
| 키보드로 메뉴 공개 | 통과 |
| 중복 상세 영역 제거 | 통과 |
| 카드 일렬 배치 및 겹침 없음 | 통과 |
| 키보드 수평 스크롤 | 통과 |
| 1440px 데스크톱 및 390px 모바일 문서 가로 넘침 | 0px / 0px |
| 다크 테마 및 새로고침 후 유지 | 통과 |
| 두 번째 도메인의 일간 조회 / 빈 응답 / 학교정보 전환 | 통과 |
| 브라우저 pageerror | 0건 |

**총 20/20 통과.** 1440px 데스크톱의 fixture 카드 폭은 259.1875px, 간격 16px이며 8개 카드의 y 좌표가 동일했다. 앞의 다섯 카드가 온전히 동시에 보인다. 실제 운영 사진 데이터는 공급되지 않으므로 사진 기능은 제어된 응답으로 검증했다. 마우스 드래그 및 물리적 모바일 터치 제스처를 별도 자동화하여 검증하지는 않았다. 전역 폰트 코드 계약 및 원본 FanGallery blob 회귀 검사는 전체 Node 테스트에서 통과했다. 별도 실브라우저 typography smoke 요청은 HTTP 429 호출 제한을 받아 이 시점에는 완료되지 않았다. 추가 확인 시 본 기록을 보완한다.

개발기 실측 기록은 별도 REST Git Data API 커밋으로 남긴다. 문서 커밋 역시 기존 main 기반 빌드 트리거의 대상이며, 위 결과는 코드 구현 커밋에 대한 것이다.

## 9. 설계 의사결정 기록 및 변경량 재감사

2026-12-03 후속 개발기 보강. 구현 커밋과 직전 기준 커밋의 GitHub compare 결과 및 현재 main의 실제 소스를 다시 읽었다. 아래는 코드 구현 당시의 판단을 소스 근거로 정리한 회고이며, 새로운 코드 변경이나 신규 브라우저 실험을 의미하지 않는다.

- 기준점: [전역 GOV 적용 완료](https://github.com/hslcrb/mcp-for-hanbom/commit/6ae100c321f109050e797330942633dd82f054f2)
- 구현: [급식 포스터 캐러셀](https://github.com/hslcrb/mcp-for-hanbom/commit/d6b33bad6b340fec113d69c65be8ea342fa01edc)
- 최초 실측 증거 기록: [배포·회귀검증 개발기](https://github.com/hslcrb/mcp-for-hanbom/commit/8d5928c6ec34703f3af3eba504fc247e14c0156e)
- [구현 전체 diff](https://github.com/hslcrb/mcp-for-hanbom/compare/6ae100c321f109050e797330942633dd82f054f2...d6b33bad6b340fec113d69c65be8ea342fa01edc)

변경 파일 11개, 추가 268줄, 삭제 127줄. 아래 수치는 구현 커밋 1건에만 해당하며 이후 문서 수정량은 포함하지 않는다.

| 파일 | 추가 | 삭제 | 역할 |
| --- | ---: | ---: | --- |
| `CHANGELOG.md` | 7 | 0 | 변경 이력 |
| `README.md` | 2 | 3 | 현행 설명 |
| `app/globals.css` | 28 | 7 | 포스터와 레일 스타일 |
| `components/meal-gallery.jsx` | 54 | 23 | DOM·상태·이벤트 |
| `docs/MEAL_POSTER_CAROUSEL_2026-12-03.md` | 43 | 0 | 최초 개발기 |
| `lib/meal-gallery.mjs` | 34 | 44 | 표시용 데이터 모델 |
| `scripts/browser-neis-smoke.mjs` | 36 | 25 | 상호작용 검증 |
| `scripts/browser-typography-smoke.mjs` | 9 | 3 | 실제 폰트 검증 절차 |
| `test/meal-gallery.test.mjs` | 37 | 0 | 신규 회귀 테스트 |
| `test/next-migration.test.mjs` | 9 | 7 | 라우팅 및 통합 계약 |
| `test/typography.test.mjs` | 9 | 15 | 전역 폰트·원본 보존 |

### 9.1 요구사항 추적

| 요구 | 코드상 구현 | 검증 범위 |
| --- | --- | --- |
| 사진이 없으면 메뉴를 문자로 읽을 수 있어야 함 | MealPoster의 reveal = !loaded || hovered || focused || expanded | 무사진 fixture 및 실제 주간 급식 |
| 사진 실패도 같은 레이아웃으로 복구 | img onError, data-photo=error, 사진 노드 제거 | HTTP 404 fixture |
| 사진이 있다면 큰 이미지와 50% 검정 오버레이 | object-fit:cover, 전체 inset, rgb(0 0 0 / 50%) | 합성 이미지 로드 및 computed background |
| 하단 난색 그라데이션과 메뉴 공개 | 57%부터 시작하는 warm gradient, footer pointerenter, 메뉴 opacity/translateY | 하단 호버 진입 및 카드 바깥 이탈 |
| 대표 메뉴와 요일·일자를 크게 | title, date, day 독립 클래스 | 대표 메뉴 및 날짜의 실제 텍스트 |
| 모든 카드를 일렬로 | flex, overflow-x:auto, scroll snap, 고정 비율 | 8개 카드 bounding rect 및 1440/390px 폭 |
| 별도 장식 삭제 | 급식 컴포넌트는 rail과 카드만 반환 | 중복 details 없음 |
| 전역 글꼴 유지 및 요소별 스타일 | 기존 전역 토큰 유지, 크기·굵기·자간 분리 | Node 계약 통과; 별도 실브라우저 폰트 검사는 미완료 |

### 9.2 기존 구조와 새 구조

```text
이전
NEIS dishes → SVG 데이터 URI → FontFaceSet 로드 → Canvas PNG
 → FanGallery → 겹쳐진 카드 + 라벨/태그 + 별도 details

현재
NEIS REST / 오늘 요약
 → NeisDashboard.Rows(kind=meals)
 → MealGallery(items)
 → mealCard(item,index) / 표시 전용 데이터 모델
 → MealPoster
    ├─ 선택적 사진
    ├─ 50% 검정 오버레이 (로드 성공 시에만)
    ├─ 부메뉴 목록 (DOM)
    ├─ 난색 그라데이션
    └─ 대표 메뉴 + 요일/일자 (DOM)
```

기존 FanGallery 파일을 삭제하는 대신 급식에서 마운트만 해제했다. 다른 곳에서 재활용하거나 변경 전 상태를 조사할 수 있고, 기존 blob 동일성 테스트도 유지된다. 원본 응답의 dishes를 직접 수정하지 않고 표시 단계에서만 가공하므로 REST/MCP의 원자료 계약과 신규 UI의 표현 정책을 분리할 수 있다. 기존 Canvas 변환을 없애 생성 및 폰트 로딩 대기 단계를 줄였지만, 이번 작업에서는 CPU·메모리·LCP 전후 벤치마크를 측정하지 않았으므로 성능 개선율을 숫자로 주장하지 않는다.

### 9.3 상태 전이 상세

| 사진 입력/이벤트 | data-photo | 메뉴 공개 규칙 | 이미지 |
| --- | --- | --- | --- |
| URL 없음 | none | 항상 표시 | 없음 |
| URL 있음, 로드 대기 | pending | 항상 표시 | 투명 |
| 로드 성공 | loaded | hovered 또는 focused 또는 expanded | 표시 |
| 404/디코딩 실패 등 onError | error | 항상 표시 | 노드 제거 |
| 성공 상태에서 footer 호버 | loaded | hovered=true | 그대로 |
| 카드 전체에서 포인터 이탈 | loaded | hovered=false, 나머지 플래그에 따름 | 그대로 |
| 키보드 focus-visible / blur | loaded | focused 변경 | 그대로 |
| footer 클릭 | loaded | expanded 반전 | 그대로 |
| footer에서 Escape | loaded | 세 공개 플래그 false | 그대로 |

정확한 구현에서 호버 해제는 하단 버튼 이탈이 아닌 카드 전체 이탈에 연결된다. 이는 상세 메뉴 영역으로 커서를 옮겼을 때 즉시 사라지지 않게 하는 결과를 낳는다. 단, 이는 사용자 시안에 대한 구현상 해석으로, 하단 영역에서 벗어나는 즉시 접히는 동작과는 다르다. 하단 버튼에 키보드 포커스가 있으면 expanded=false여도 focused=true인 동안 공개 상태가 지속될 수 있으므로, Enter 두 번으로 닫히는 토글 계약을 보장한다고 문서화하지 않는다.

### 9.4 시각 스타일 수치 및 구현 정책

| 항목 | 실제 CSS |
| --- | --- |
| 포스터 폭 | clamp(220px,18vw,272px) |
| 포스터 비율 | 307/450 |
| 카드 간격 | 데스크톱 16px, 600px 이하 12px |
| 레일 최대 폭 | 1600px |
| 포스터 배경 | #fff |
| 상단 메뉴 영역 | inset:8% 7% 42% |
| 하단 정보 영역 | min-height:35%, padding:0 7% 10% |
| 그라데이션 | 0~57% transparent → 62% warm 18% → 74% warm 75% → 83~100% warm |
| 대표 메뉴 | 25~38px, weight 550, tracking -.055em |
| 요일/일자 | 24~36px, weight 430, tracking -.045em |
| 일자 숫자 | weight 520, tabular-nums |
| 부메뉴 | 17~24px, weight 450, line-height 1.27 |
| 사진 및 오버레이 등장 | opacity 280ms |
| 메뉴 등장 | opacity 260ms, translateY 320ms |
| 동작 축소 환경 | transition 제거, 키보드 스크롤 auto |

모바일에서 제목 30px, 날짜 28px, 메뉴 21px로 별도 지정한다. 6개 팔레트 선택은 index % 6으로 결정되며 음식별 색을 분류하거나 사진 색을 분석하는 알고리즘은 아니다. 사용자는 난색 전용을 요구했지만 세부 색상 값, 전환 지점, 반응형 수치는 구현자가 정했다.

### 9.5 데이터 정제 사례와 대표 메뉴 선정의 한계

| 원본 | 화면 표시 |
| --- | --- |
| ★ 소갈비찜 (5.6.10.13.) * | 소갈비찜 |
| 김치 [9] | 김치 |
| 현미밥(친환경) (1.2) | 현미밥(친환경) |
| 떡(찹쌀) | 떡(찹쌀) |
| 오곡밥 (1. 2. 5.) | 오곡밥 |

NFKC → 숫자형 괄호 및 대괄호 제거 → 양끝 장식 기호 제거 → 공백 정리의 순서를 유지한다. 숫자만 있는 괄호가 반드시 알레르기 번호인지 원자료의 의미까지 판별하는 것은 아니므로 수량이 숫자 괄호로 표현된 특수 메뉴도 제거될 가능성이 있다. 원자료에 근거한 알레르기 확인 기능을 식단 카드 자체가 대체하지 않는다.

대표 메뉴 우선순위는 명시적 main_dish 일치 → 대표 후보 정규식 최초 일치 → 일반 반찬·밥·국 등을 제외한 최초 일치 → 첫 메뉴 → 빈 배열이면 '급식'이다. 같은 음식이 중복 등록되면 대표 음식의 해당 인덱스만 제외하고 나머지는 유지한다. 사진 URL 선택은 image_url, photo_url, imageUrl, photoUrl 순으로 검사한다. 허용 스킴/형식 검사만 구현되어 있으며 출처 신뢰성·저작권·원본과의 일치 여부를 증명하지 않는다.

## 10. 운영·유지보수 인계

### 재현 절차

1. 저장소에서 기존 lockfile과 .node-version을 사용해 의존성을 설치한다.
2. npm run check로 Node 테스트 및 lockfile 검증을 수행한다.
3. npm run audit:check로 취약점 검사, npm run build:cf로 OpenNext 번들 생성을 확인한다.
4. 기존 main → Cloudflare Workers Builds 경로에서 배포 결과와 Worker version을 확인한다. GitHub Actions를 추가하지 않는다.
5. npm run verify:live로 양 도메인의 웹·REST·MCP 초기화 및 도구 목록을 검사한다.
6. scripts/browser-neis-smoke.mjs와 scripts/browser-typography-smoke.mjs를 별도 Browser Run에서 실행한다. 호출 제한을 받으면 성공으로 간주하지 않고 해당 검증을 미완료로 기록한다.
7. 실운영 페이지 https://data.hanbom.rhee.life/neis 및 https://mcp.hanbom.rhee.life/neis 의 오늘 요약·일주일·월간·빈 결과를 확인한다.

위 절차는 재현 가이드이며 이번 문서 보강에서 명령을 다시 실행한 것은 아니다. 실제 배포와 기존 검증 증거는 8절에 보존한다.

### 회귀 위험과 후속 작업 목록

| 우선도 | 작업 | 상태 |
| --- | --- | --- |
| 높음 | 알레르기 정보의 접근 가능한 별도 경로 재검토. 아코디언 삭제 요구와 식품 안전 정보 제공 간 균형 | 미해결 / UI 변경 별도 승인 필요 |
| 높음 | 공식 사진 출처·날짜/식사 구분 매칭·권리·CSP 확인 | 사진 연동 미실시 |
| 중간 | 전역 GOV 실제 폰트 로딩 재검증 | 이전 429, 미완료 |
| 중간 | 물리적 모바일 터치 및 마우스 드래그 실측 | 미완료 |
| 중간 | 긴 대표 메뉴의 다중 줄에서 메뉴 영역과 footer 충돌 여부, 팔레트별 텍스트 명암 대비 | 별도 스트레스 테스트 미실시 |
| 중간 | 하단 키보드 토글과 메뉴 영역 포커스 이동, 화면 낭독기 실사용 검증 | 기본 키보드 공개만 검증 |
| 낮음 | 모바일 간격 12px인데 키보드 스크롤 step에 16px이 고정된 점, 실제 gap 기반 계산 검토 | 코드 검토에서 발견 |
| 낮음 | 날짜가 아닌 인덱스 기반 색상 배정으로 조회 범위 변경 시 같은 날짜 색상이 달라질 수 있는 점 | 현재 명시된 구현 선택 |

### 종료 판정 및 범위

구현 커밋의 Node 110/110, 브라우저 20/20, 운영 24/24, 보안 감사 0건과 배포 성공은 이전 실측으로 확인되었다. 모든 브라우저·접근성·사진 실서비스 조건을 전수 검증한 것은 아니다. 이전 개발기는 이력을 보존하고, 본 문서를 급식 카드의 현행 설계 기준으로 사용한다. 이전 [Next.js 전환 개발기](NEXTJS_MIGRATION_2026-12-03.md)와 [전역 GOV 개발기](PRETENDARD_GOV_2026-12-03.md)의 Fan Gallery/Canvas 설명은 당시 구현에 해당한다.

이번 후속 커밋은 개발기만 변경한다. 서비스 코드, 패키지, Secret, 데이터 제공자, Cloudflare 배포 설정을 수정하지 않는다. CONTRIBUTING.md의 문서·API 호환성 및 GitHub Actions 금지 규칙을 유지한다. 기존 main 직접 커밋 흐름에 맞춰 REST API로 문서만 갱신하며, 별도 브랜치나 PR을 생성하지 않는다.

## 11. 후속 개편 | 가변 항목 중앙 정렬·가변 폰트 마이크로인터랙션

### 사용자 관찰 및 원인
사용자 제공 화면에서 오늘 요약의 단일 급식 포스터가 화면 가장 왼쪽에 붙었다. 기존 .meal-carousel은 넓은 viewport 안에서 flex 기본값(start)을 사용했기 때문에 포스터 수가 적을수록 여백이 오른쪽에 몰렸다. 단순히 overflow가 있는 flex viewport에 justify-content:center를 적용하면 시작 카드가 음수 스크롤 영역으로 밀려 접근할 수 없게 될 수 있다.

### 컴포넌트 계층 및 책임
- components/ui/centered-carousel.jsx: 독립적인 범용 CenteredCarousel. children, label, className을 받으며 항목 수를 가정하지 않는다. 스크롤 viewport와 max-content track을 분리한다. 레일 중앙 배치 및 가변 길이, 마우스 드래그, native touch, 키보드 Home/End/Arrow 동작만 소유한다.
- components/meal-poster.jsx: 독립 MealPoster. 단일 식단 view model의 사진 성공·실패·미제공 상태, 메뉴 공개 및 하단/텍스트 UI를 소유한다. 각 메뉴 HoverText는 독립적인 가변 font-weight 전환을 갖는다.
- components/meal-gallery.jsx: 공식 식단 items를 mealCard를 통해 view model로 변환하고 MealPoster를 순서대로 CenteredCarousel children에 연결한다. 0개는 기존 빈 결과, 1개 이상은 모두 같은 경로. 별도 슬라이드 UI나 장식은 추가하지 않는다.
- app/globals.css: viewport와 track의 스타일 계약, 카드의 난색/사진 레이어 및 마이크로인터랙션을 분리한다. 기존 NEIS REST/MCP, 전역 GOV 폰트, 원본 21st.dev 파일과 의존성을 변경하지 않는다.

### 가운데 정렬 알고리즘
viewport는 기존 1600px 최대 폭을 유지한다. track은 width:max-content; min-width:100%; justify-content:center; box-sizing:border-box로 정의한다. 항목의 폭 합과 gap이 viewport보다 작으면 track 폭이 viewport와 같아지고 양쪽에 같은 여백이 발생한다. 넘으면 track이 콘텐츠만큼 커져 첫 카드부터 마지막 카드까지 음수 좌표 없이 접근할 수 있다. 화면에 들어오는 1~N개는 그룹 중심이 일치하며 overflow 상태는 시작 위치에서 수평 스크롤할 수 있게 유지한다. 모든 항목을 좁은 화면에 축소해 억지로 넣지 않는다. 메뉴·대표 메뉴·요일·일자도 중앙 정렬로 변경한다.

### 모션 설계
- HoverText: Pretendard GOV variable의 실제 font-weight를 평상시 450(메뉴)/550(대표 메뉴)에서 hover 760으로 85ms에 증가, 이탈 시 125ms로 복귀. 다른 줄은 반응하지 않는다. date/day는 700으로 증가한다.
- 보이지 않는 heavy-weight 의사 요소를 동일한 CSS grid cell에 두어 굵어진 최대 글리프 폭/높이를 먼저 확보한다. 실제 글자만 그려지고 메뉴 행의 높이 재계산 및 인접 행 점프를 줄인다.
- 사진은 기존 50% shade와 난색 레이어를 유지하며 hover에서 1.025배 확대(480ms). 카드 전체는 3px 미세 상승(240ms), 그림자 260ms, footer press .985 scale. 메뉴는 opacity 200ms / translateY 280ms. 빠른 cubic-bezier(.16,1,.3,1) 곡선을 사용한다. CSS로 구현하여 JS 애니메이션 루프 및 신규 패키지를 만들지 않는다.
- 실제 fine-pointer/hover에서만 미세 효과를 활성화하고 dragging 중 억제한다. reduced-motion에서는 transform/transition을 제거하되 굵기 변화는 즉시 반영한다.
- 카드 내부를 두 grid row로 재배치하여 길어진 제목에 footer가 먼저 공간을 확보하고 나머지 메뉴 영역은 min-height:0과 내부 세로 스크롤을 유지한다. 메뉴 텍스트가 지나치게 긴 경우와 실제 대비 수치 검증은 별도 스트레스 테스트가 필요하다.
- 스크롤 가능한 경우에만 마우스 6px 임계값과 pointer capture를 사용하고 드래그 동안 scroll snap을 끈다. 종료/취소/capture 상실 시 복구한다. 방향키 이동 폭은 실제 track gap을 읽어 모바일 12px/데스크톱 16px 차이를 반영한다. 화면이 꽉 차지 않은 상태에서는 스크롤을 강제하지 않는다.

### 검증 계획과 범위
기존 테스트 110개 계약을 유지하면서 컴포넌트 조합, 안전한 중앙 정렬, 줄별 weight 예약 및 reduced-motion에 대한 두 Node 테스트를 추가했다. 브라우저 스크립트에 1/2/3/5개 fitting center, 8개 overflow, hover computed weight 450→760→450, 인접 줄 불변, 줄 크기 유지, 드래그, 390px 단일 카드 중앙 및 reduced-motion을 추가했다. 실제 실행 결과는 후속 기록에 별도로 기록한다. 사용자 지시에서 구체적인 weight 값, 시간, easing, 내부 grid 수치, overflow 시작 정책은 정해지지 않아 위 값으로 결정했다. 사진 실연동 및 실제 물리적 터치 검증은 본 개편 범위 밖이다. GitHub Actions를 사용하지 않는다.

### 후속 개편 실측 결과 (2026-12-03 21:46 KST 이후)

- 구현 커밋: [d310d9f](https://github.com/hslcrb/mcp-for-hanbom/commit/d310d9f759afda9266aa8ba627654c98b36c87a6)
- Cloudflare Workers Builds `46e599dd-f61f-4f16-b3af-51915192f711`: stopped / success, 2026-12-03T12:46:31.021Z 종료.
- Node 테스트 **112/112**, 실패 0, 보안 감사 전체 0건.
- Next.js webpack 컴파일 3.4초, TypeScript 검사 2.9초, OpenNext 번들 성공. 배포 Worker version `82f9b2c4-6c87-43a7-b281-c0e5f970464b`.
- 두 도메인 운영 HTTP·REST·MCP 초기화/목록 검사 **24/24**, 실패 0.

원격 Playwright 통합 테스트는 Browser Rendering API에서 HTTP 429와 긴 재시도 제한(40389초)을 반환하여 실행되지 않았다. 제한을 우회하거나 이전 20개 테스트를 이번 신규 버전의 검증 결과로 재사용하지 않았다. 별도 로컬 Chromium에서 이번 커밋의 레이아웃 및 HoverText CSS/DOM 구조를 재현한 정적 fixture를 실행했다. 외부 웹폰트·운영 JS 번들·실제 API는 로컬에 연결하지 못했으므로 이는 운영 통합 테스트가 아니라 CSS 레이아웃/모션의 분리 검증이다.

| 로컬 Chromium 화면 폭 | 카드 개수 | 결과 |
| --- | --- | --- |
| 1916px | 1, 2, 3, 5 | fitting 그룹 및 레일 중심 오차 0px |
| 1440px | 1, 2, 3, 5 | fitting 그룹 및 레일 중심 오차 0px |
| 390px | 1 | fitting 그룹 및 레일 중심 오차 0px |
| 1916px, 1440px | 8 | 레일 중심 오차 0px, 시작 카드 및 마지막 카드 접근 가능 |
| 390px | 2, 8 | 레일 중심 오차 0px, 시작 카드 및 마지막 카드 접근 가능 |

13개 기하학 사례 모두 문서 가로 넘침 0px. fitting 그룹은 양쪽 여백이 동일했다. 예를 들어 1916px 단일 카드의 폭 272px, 레일 폭 1600px, 레일 내부 좌우 여백 각 664px. 1440px에서 5개 그룹의 좌우 여백 각 약 24.03px. 390px 단일 카드의 좌우 여백 각 56.25px. overflow 그룹은 레일 자체를 가운데 놓되, 콘텐츠 시작점부터 접근 가능하게 한다.

별도 호버 테스트: CSS computed font-weight 450→760→450, hover transition 0.085s, 복귀 transition 0.125s, 인접 행 450 유지. 검사한 행의 예약 박스 폭 78.171875px 및 높이 27.421875px가 호버 전후 동일했다. reduced-motion에서 transitionDuration=0s 확인. 이 두 사례를 포함해 로컬 fixture **15/15** 통과. 대체 시스템 폰트 환경에서 CSS 속성 및 박스 크기를 측정했으므로 Pretendard GOV 실글리프/가변 보간 및 실제 운영 데이터에서 모든 행의 줄바꿈 안정성을 검증했다고 주장하지 않는다.

남은 검증: 운영 브라우저의 새 React 컴포넌트 포인터 드래그, 사진 성공/실패 회귀, 실제 GOV 글꼴 및 computed weight, 스크린리더/물리 터치. 새 테스트 스크립트는 저장소에 이미 커밋되어 있다. 신규 의존성·GitHub Actions 없음. 이번 후속 기록은 검증 결과 문서만 변경한다.

## 12. 후속 UX 개편 — 로딩 형태 유지 및 항상 보이는 메뉴

[2026-12-03 후속 개발기](NEIS_LOADING_ALWAYS_VISIBLE_2026-12-03.md)를 현행 UX 기준으로 적용한다. 사진이 있을 때 메뉴를 숨기거나 내부 스크롤을 사용했던 이전 절의 설명은 해당 버전의 이력이다. 새 구현은 항상 보이는 메뉴, 범용 HoverText의 굵기+6% 확대, SkeletonLine/LoadingIndicator, 같은 조회 결과 유지 및 내용 기반 카드 높이를 사용한다. 실제 검증 결과는 후속 개발기에 기록한다.
