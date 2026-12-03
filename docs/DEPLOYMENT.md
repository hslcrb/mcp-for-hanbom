# Cloudflare Workers Builds 자동 배포 및 운영

**현행 구성 안내 (2026-12-03): `data.hanbom.rhee.life`와 추가 별칭 `mcp.hanbom.rhee.life`를 같은 Worker에 연결합니다. 대시보드·REST·MCP는 모두 공개이며, 기존 Cloudflare Access 앱은 비활성 호스트에 보관합니다.** [Access 복구 가이드](ACCESS_SUSPENSION_2026-11-10.md) · [추가 도메인 개발기](MCP_DOMAIN_ALIAS_2026-12-03.md)

## 2026-12-03 Next.js 전환

웹 화면은 Next.js App Router와 OpenNext Cloudflare를 사용한다. 기존 Worker의 MCP·REST 처리는 `worker-next.mjs`에서 기존 `worker.mjs`로 분기한다. `npm run deploy`는 OpenNext 빌드와 배포를 포함한다. 상세: [Next.js 전환 개발기](NEXTJS_MIGRATION_2026-12-03.md).

## 목표와 실제 연결

**GitHub Actions 없음.** Cloudflare GitHub 통합이 `hslcrb/mcp-for-hanbom` 저장소 `main` 브랜치의 변경을 감지해 빌드·배포합니다.

| 설정 항목 | 값 |
| --- | --- |
| Git provider | `GitHub` |
| Provider account | `hslcrb` |
| Repository | `mcp-for-hanbom` |
| Production branch | **`main`** |
| Root directory | `/` |
| Build command | **`npm run check`** |
| Deploy command | **`npm run deploy`** |
| Node version (Build 환경변수) | `24.22.1` |
| Preview builds | `off` |
| Worker name | `mcp-for-hanbom` |
| Custom Domains | **`data.hanbom.rhee.life`**, **`mcp.hanbom.rhee.life`** |
| 권장 MCP URL | **`https://mcp.hanbom.rhee.life/mcp`** |
| 기존 호환 MCP URL | `https://data.hanbom.rhee.life/mcp` |
| workers.dev | `false` |
| Preview URLs | `false` |
| Cloudflare account | 소유자의 Cloudflare 계정 |

설정 원본: 저장소 루트 `wrangler.jsonc`, `package.json`. `wrangler.jsonc`의 `routes`에 두 호스트를 각각 `custom_domain: true`로 선언해 후속 배포에도 함께 유지합니다. 별칭 추가이며 기존 주소를 제거하거나 새 주소로 강제 리다이렉트하지 않습니다.

## 빌드 흐름

1. GitHub REST Git Data API로 변경 파일의 tree와 commit을 생성하고, 확인한 이전 head를 기준으로 `main` ref를 갱신합니다.
2. GitHub 연결을 통해 Cloudflare Workers Builds가 `main` 변경을 감지합니다.
3. `npm run check`로 Node 구문 검사와 전체 테스트를 실행합니다.
4. `npm run deploy`가 OpenNext 빌드를 실행한 후 배포하여 `mcp-for-hanbom` Worker에 배포합니다.
5. 두 Custom Domain은 같은 Worker를 호출하며, 웹·REST·MCP 경로를 동일하게 사용합니다.

Cloudflare Build token은 Cloudflare 계정의 Workers Builds에만 저장하고 값 자체는 GitHub·문서·로그에 복사하지 않습니다. 이전 설정에서 기존 Build token을 재사용했으므로 최소 권한·전용 token 교체를 추후 권장합니다.

## 의존성 및 Secret 관리

- `package-lock.json`을 커밋하여 `npm ci`로 정확한 의존성을 설치한다. `npm run ci:check`는 clean install과 검증을 묶어 실행한다. `npm run check`는 lockfile v3와 manifest 일치, public npm registry, integrity를 검사한다.
- Node 버전은 `.node-version` 및 Workers Builds 환경 설정에서 24.22.1로 맞추며 `packageManager`는 npm@10.9.2로 고정한다.
- 운영 Secret은 Cloudflare Worker에만 설정한다. 빌드 환경에 NEIS 또는 대학알리미 키를 복제하지 않는다. `wrangler.jsonc`의 `secrets.required`를 유지하여 배포 시 검증한다.
- 모든 웹 페이지가 동적이고 OpenNext cache 바인딩을 사용하지 않는 현재 구성은 `scripts/deploy-worker.mjs`에서 OpenNext 빌드 후 Wrangler로 직접 배포한다. 새 cache 바인딩을 도입하는 경우 스크립트가 배포를 거부하므로 OpenNext 캐시 준비를 다시 검토한다.
- `npm run audit:check`는 배포 전에 실행되어 npm 보안 감사에서 moderate 이상 취약점 또는 감사 실패가 발생하면 배포를 차단한다. 현재 하위 의존성 overrides의 사유는 [개발기](NEXTJS_MIGRATION_2026-12-03.md)에 기록한다.
- `npm run verify:live`는 두 운영 호스트의 SSR, Next 정적 파일, API 연결 상태 및 대표 데이터, MCP 초기화와 78개 도구 목록을 점검한다. `npm run deploy` 후 자동 실행하며 실패를 성공으로 처리하지 않는다.

## 실제 배포 시 주의사항

- `/` 대시보드, `/api/*` REST, `/mcp` MCP는 현재 공개 구성입니다. 비로그인 요청에 Access 로그인 페이지가 나타나면 도메인에 일치하는 Access 앱을 확인합니다.
- 과거 Access 앱과 정책은 복구용 보관 상태이며, 추가 별칭을 연결하기 위해 다시 활성화하지 않습니다.
- 운영 호스트는 `data.hanbom.rhee.life`와 `mcp.hanbom.rhee.life`입니다. 이전 `hanbom.rhee.life`로 서비스를 복원하는 작업은 아닙니다.
- 브라우저에서 `/`는 대시보드를 제공합니다. MCP 클라이언트에는 `/mcp`까지 포함한 URL을 등록하며, 단순 `GET /mcp`의 405 응답은 의도된 동작입니다.
- 학교 RSS 원본의 데이터가 정상 응답하는지는 별도 시험해야 합니다. 배포 성공만으로 RSS 본문까지 검증되지는 않습니다.
- `Cloudflare Worker -> Workers Builds`의 실제 빌드 commit SHA, 테스트 통과, 배포 버전을 확인합니다.

## 검증용 명령

```bash
npm ci
npm run check
curl -i https://data.hanbom.rhee.life/api/meta
curl -i https://mcp.hanbom.rhee.life/health
curl -i https://mcp.hanbom.rhee.life/api/catalog
curl -i https://mcp.hanbom.rhee.life/mcp-setup
curl -sS -X POST https://mcp.hanbom.rhee.life/mcp \
  -H 'Content-Type: application/json' \
  -H 'Accept: application/json, text/event-stream' \
  --data '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-11-25","capabilities":{},"clientInfo":{"name":"hanbom-domain-check","version":"1.0.0"}}}'
```

같은 MCP 초기화 요청을 기존 `https://data.hanbom.rhee.life/mcp`에도 보내 호환성을 확인합니다. 두 호스트에서 `/` 대시보드와 공개 REST·MCP에 불필요한 Access 로그인 리다이렉트가 없는지, `tools/list`와 대표 도구 호출이 정상인지 확인합니다. 위 명령은 검증 절차이며 실행 결과는 [추가 도메인 개발기](MCP_DOMAIN_ALIAS_2026-12-03.md)에 별도로 기록합니다.

## 장애 대응/롤백

1. 빌드가 실패하면 Workers Builds 로그의 설치·검사·배포 단계 및 브랜치/빌드 토큰 권한을 확인합니다.
2. 배포 성공 후 5xx이면 Worker 오류와 학교 RSS 상류 상태를 구분합니다.
3. 예기치 않은 Access 로그인 페이지가 나타나면 앱 도메인·경로별 정책을 확인합니다. 보호 구성을 다시 도입할 때는 복구 가이드에 따라 두 운영 호스트의 접근 범위를 함께 검토합니다.
4. 롤백은 GitHub REST API로 이전 정상 내용을 복원하는 새 커밋을 `main`에 반영해 재배포하거나 Cloudflare Worker 이전 버전으로 되돌립니다. 도메인 연결과 Worker 코드 버전은 별도 구성이므로 `routes`와 실제 Custom Domain 목록을 함께 확인합니다.

## 관련

- [Plugins 등록값](CHATGPT_PLUGINS_REGISTRATION.md)
- [보안 정책](ACCESS_SECURITY.md)
- [도메인 이전 기록](DOMAIN_MIGRATION_2026-11-10.md)
- [MCP 추가 도메인 개발기](MCP_DOMAIN_ALIAS_2026-12-03.md)
- [구축 개발기](BUILD_HISTORY_2026-11-10.md)

## 2026-11-10 실제 `main` 자동 배포 재검증

이하 수치와 단일 도메인 설명은 2026-11-10 당시 기록이며, 2026-12-03 별칭 추가 작업의 검증 결과가 아닙니다.

- canonical domain: `data.hanbom.rhee.life`
- git commit: `b20563ebc00c8342f6392b2d4b8e6e267d4df9eb`
- build uuid: `f8097809-26d4-4eb4-8731-7c1078f8eb35`
- build outcome: `success`
- Workers production version: `7daee9be-e805-4f3e-bbbb-d9245abcb281` (100% 당시 배포)
- Worker Custom Domain 목록: 새 호스트만 존재, 이전 호스트는 제거됨.
- Worker 서브도메인/preview URL: disabled.

위 수치는 Cloudflare의 실제 배포·구성 API 조회 결과입니다. 외부 인터넷에서의 HTTPS 로그인·RSS 실데이터·JSON-RPC 테스트 성공을 의미하지 않으므로 따로 확인합니다.

## 2026-11-10 공개 대시보드 전환 확인

- Cloudflare Workers Builds: commit `7ff4c294d7cf4d7485677855a45b9d6adcb61b2e` 배포 성공, Node tests 9/9 통과.
- Worker 프로덕션 버전 `c81e8b86-41b5-48ec-88d3-d2c4aa0a6b1c` 100% 배포.
- 현재는 Cloudflare Access 비적용 대시보드, 공개 REST, 공개 MCP. 기존 Access 앱의 ID/정책은 별도 라우팅되지 않는 보관 호스트로 이전했습니다.
- 재활성화: [ACCESS_SUSPENSION_2026-11-10.md](ACCESS_SUSPENSION_2026-11-10.md).
