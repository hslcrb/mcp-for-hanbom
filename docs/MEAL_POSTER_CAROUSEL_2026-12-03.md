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
