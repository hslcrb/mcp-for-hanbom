# MCP 추가 도메인 연결 개발기 · 2026-12-03

## 요청과 적용 범위

한봄 데이터 MCP를 **`https://mcp.hanbom.rhee.life/`에서도 접속**할 수 있도록 연결했다. 기존 `data.hanbom.rhee.life`를 같은 Worker의 운영 주소로 유지하면서, MCP를 등록할 때 사용할 권장 주소를 `https://mcp.hanbom.rhee.life/mcp`로 정리했다.

| 용도 | 주소 |
| --- | --- |
| 기존 웹 대시보드 | <https://data.hanbom.rhee.life/> |
| 추가 웹 대시보드 | <https://mcp.hanbom.rhee.life/> |
| 권장 MCP 엔드포인트 | `https://mcp.hanbom.rhee.life/mcp` |
| 기존 MCP 엔드포인트 | `https://data.hanbom.rhee.life/mcp` |
| 새 주소의 연결 안내 | <https://mcp.hanbom.rhee.life/mcp-setup> |

두 호스트는 `hslcrb/mcp-for-hanbom` 저장소의 **동일한 Cloudflare Worker `mcp-for-hanbom`**으로 연결된다. 기존 연결을 다른 URL로 강제 이동시키는 리다이렉트는 추가하지 않았다. `/`는 웹 대시보드이고, MCP 클라이언트에는 **`/mcp`까지 포함한 URL**을 입력한다.

## 기존 상태 확인

작업 시작 시점의 `main` 커밋은 `d33271bce023a8f3086e322962334e49e4e85bc8`였다. Cloudflare 구성에서 기존 `data.hanbom.rhee.life` Custom Domain은 활성 상태였고, 새 `mcp.hanbom.rhee.life`에는 DNS 레코드나 Worker 도메인 연결이 없었다.

`worker.mjs`는 호스트 이름을 특정 값과 비교하지 않고 URL의 경로로 요청을 분기한다. 따라서 별도 Worker나 데이터를 복제할 필요 없이 같은 서비스에 호스트를 추가할 수 있었다. 기존 읽기 전용 도구와 RSS·NEIS·대학알리미 API의 처리 방식도 그대로 사용한다.

## Cloudflare 도메인 연결

1. `rhee.life` 영역에서 새 호스트와 충돌하는 DNS 레코드가 없는지 확인했다.
2. Workers Custom Domains API로 `mcp.hanbom.rhee.life`를 `mcp-for-hanbom`에 연결했다.
3. 응답의 `enabled: true`, 대상 Worker 이름, 인증서 식별자를 확인했다.
4. 자동으로 준비되는 DNS·TLS 상태와 실제 외부 HTTPS 응답을 별도로 확인했다.

도메인 추가 시각은 **2026-12-03 10:26 KST**다. 처음에는 인증서가 `pending_validation` 상태였다. 도메인 등록 API 성공과 외부 HTTPS 성공은 서로 다른 확인 항목이므로, 최종 결과는 아래 검증 기록에 구분해 남긴다.

## 다음 배포에도 두 주소를 유지하는 설정

Cloudflare의 현재 연결만 추가하면 다음 배포의 설정과 어긋날 수 있다. 저장소의 `wrangler.jsonc`에도 두 Custom Domain을 함께 선언했다.

```json
"routes": [
  { "pattern": "data.hanbom.rhee.life", "custom_domain": true },
  { "pattern": "mcp.hanbom.rhee.life", "custom_domain": true }
]
```

`workers_dev: false`와 `preview_urls: false` 설정을 유지했다. API 키와 학교 코드 등 기존 Worker Secret의 값은 읽거나 변경하지 않았다. 대시보드·REST·MCP는 기존 공개 운영 상태를 따른다.

## 안내 화면과 문서 수정

| 파일 | 반영 내용 |
| --- | --- |
| `wrangler.jsonc` | 두 호스트의 Custom Domain을 명시 |
| `ui/mcp-setup-page.mjs` | 권장 MCP 주소 변경, 화면 표시를 `MCP_ENDPOINT` 상수와 연결 |
| `ui/mcp-setup-client.mjs` | 복사 버튼의 실제 복사값 변경 |
| `test/mcp-setup.test.mjs` | 안내 화면과 복사값의 기존 검증 기대값 갱신 |
| `scripts/verify-live-mcp.mjs` | 기본 검증 주소 변경, 환경변수로 기존 주소 검사 가능 |
| `README.md`, `CHANGELOG.md` | 추가 도메인과 권장 연결 주소 안내 |
| `docs/DEPLOYMENT.md` | 두 호스트의 배포 구성, 공개 운영 기준의 검증 절차 |
| `docs/API_REFERENCE.md`, `docs/ARCHITECTURE.md` | 같은 Worker를 공유하는 두 주소와 경로 설명 |
| `docs/CHATGPT_PLUGINS_REGISTRATION.md` | 등록용 주소와 기존 연결 호환 안내 |
| 과거 도메인 이전·MCP 안내 개발기 | 당시 본문을 보존하고 상단에 이번 변경 링크 추가 |

운영 문서에는 대시보드가 공개라는 설명과 과거 Access 로그인이 필요하다는 설명이 함께 남아 있었다. 현행 절차는 공개 운영 상태에 맞췄고, 과거 보호 정책과 당시 검증 기록은 이력으로 남겼다.

## 배포 방식

변경 사항은 **GitHub REST API로 `main`에 커밋**한다. Cloudflare GitHub 통합이 해당 변경을 받아 기존 Workers Builds를 실행한다.

1. `npm run check`: JavaScript 구문과 기존 테스트 실행.
2. `npm run deploy`: Wrangler로 같은 Worker에 배포.
3. Cloudflare 빌드의 커밋 SHA·결과와 프로덕션 배포 버전 확인.
4. 기존 주소와 새 주소에서 웹·MCP 요청을 각각 확인.

GitHub Actions 워크플로는 추가하거나 실행하지 않는다.

## 검증 기록

### 로컬 검사

- `npm run check` 통과: **99개 테스트 성공, 실패 0개**.
- `git diff --check` 통과.
- 기존 주소를 사용하는 안내 페이지 테스트에서도 표시되는 MCP URL과 복사값이 새 권장 주소인지 확인했다.
- Worker의 데이터 처리·라우팅·인증 로직은 이번 변경에서 수정하지 않았다.

### 외부 검사 항목

| 확인 항목 | 기대 결과 |
| --- | --- |
| 양쪽 호스트의 `GET /` | 대시보드 HTML, HTTP 200 |
| `GET /health` | HTTP 200, `status: ok` |
| `GET /mcp-setup` | 새 MCP 주소가 표시·복사되는 안내 페이지 |
| `POST /mcp`의 `initialize` | 서버 정보와 협상된 프로토콜 반환 |
| `POST /mcp`의 `ping` | 정상 JSON-RPC 결과 |
| `POST /mcp`의 `tools/list` | 기존 읽기 전용 도구 78개 |
| 대표 RSS 조회 도구 | 학교 공식 RSS 출처와 실제 수집 결과 반환 |

`GET /mcp`의 HTTP 405는 POST JSON-RPC 전용 경로의 정상 동작이다. 브라우저 주소창으로 MCP 경로를 여는 것만으로 연결 성공 여부를 판단하지 않는다. 학교 RSS 원본 출처는 [한봄고등학교 공식 공지사항 RSS](https://hanbom-h.goesw.kr/hanbom-h/na/ntt/selectRssFeed.do?mi=17249&bbsId=10062)다.

### 최종 배포와 외부 검증 결과

**2026-12-03 10:31~10:32 KST에 새 주소와 기존 주소의 실제 HTTPS·MCP 요청을 모두 확인했다.**

| 배포 항목 | 확인한 값 |
| --- | --- |
| 구현·문서 커밋 | [`ea1e740bb3d5071cb6bc2f2e208346430d060bf8`](https://github.com/hslcrb/mcp-for-hanbom/commit/ea1e740bb3d5071cb6bc2f2e208346430d060bf8) |
| Workers Builds ID | `bc882072-c804-4193-b48b-9e799198bdfe` |
| 빌드 결과 | `stopped / success`, 위 `main` 커밋과 일치 |
| 빌드 완료 | 2026-12-03 10:31:22 KST |
| 검증 당시 프로덕션 버전 | `34312c63-ec56-420a-9e0e-05202fb2f625`, 트래픽 100% |
| 두 Custom Domain | 같은 `mcp-for-hanbom`에 연결, 각각 `enabled: true` |
| 신규 TLS 인증서 | 10:30 KST에 `active` 확인, 새 호스트를 인증서 SAN에 포함 |
| Workers 개발·미리보기 URL | 둘 다 비활성 유지 |

| 실측 항목 | `mcp.hanbom.rhee.life` | `data.hanbom.rhee.life` |
| --- | --- | --- |
| `GET /` | 200, 대시보드 HTML | 200, 대시보드 HTML |
| `GET /health` | 200, `status: ok`, `version: 3.0.0` | 200, 같은 상태·버전 |
| `GET /mcp-setup` | 200, 새 권장 URL 표시 | 200, 새 권장 URL 표시 |
| 안내 화면의 복사값 | 새 `https://mcp.hanbom.rhee.life/mcp` | 같은 새 권장 URL |
| MCP `initialize` | 200, `hanbom-rss-mcp` 3.0.0 | 200, 같은 서버 정보 |
| MCP `ping` | 200, 정상 JSON-RPC 결과 | 200, 정상 JSON-RPC 결과 |
| MCP `tools/list` | 200, 도구 78개·중복 없음 | 200, 도구 78개·중복 없음 |
| `get_school_feed_status` | 200, 공지 55건, `complete: true` | 200, 공지 55건, `complete: true` |

검증한 요청은 모두 요청한 호스트에서 직접 응답했으며, 다른 호스트나 Access 로그인 화면으로 이동하지 않았다. 대표 RSS 조회는 `isError: false`, `partial: false`, `failed_feeds: []`였고 공식 학교 RSS 출처를 반환했다. 공지 55건은 검증 시점에 RSS에 포함된 수량이다.

안내 화면 검증은 HTTPS로 받은 HTML의 표시 URL과 포함된 클립보드 스크립트 값을 확인한 것이다. 브라우저에서 실제 복사 버튼을 누르는 조작 시험을 수행했다는 의미는 아니다. 이번 외부 검증은 도메인·MCP 연결과 대표 RSS 도구를 대상으로 했으며, 78개 도구를 모두 실데이터로 실행한 검사는 아니다.

이 결과 기록은 위 구현 커밋의 배포와 관측 사실을 보존하는 후속 문서 커밋으로 반영한다.

## 관련 문서

- [README](../README.md)
- [운영·배포](DEPLOYMENT.md)
- [MCP 등록 안내](CHATGPT_PLUGINS_REGISTRATION.md)
- [API Reference](API_REFERENCE.md)
- [2026-11-10 도메인 이전 기록](DOMAIN_MIGRATION_2026-11-10.md)
