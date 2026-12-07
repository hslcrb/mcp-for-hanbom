# HANBOM DATA

[개발기 전문](https://data.hanbom.rhee.life/development) · [Markdown 작성 및 빌드 가이드](docs/DEVELOPMENT_JOURNAL_2026-12-03.md) · [한국어·English·日本語 통합 개발기](docs/integrated-history/p08.md)

날짜 접미사가 있는 공개 개발기 `docs/*_YYYY-MM-DD.md`는 빌드 시 자동으로 수집되어 /development의 목차와 본문을 구성합니다. 문서와 생성 결과를 따로 유지하지 않습니다.

**한국 교육 공공데이터를 하나의 웹·REST·MCP로 연결하는 오픈소스 프로젝트.**

[Live Website](https://data.hanbom.rhee.life/) ·
[NEIS Dashboard](https://data.hanbom.rhee.life/neis) ·
[University Education](https://data.hanbom.rhee.life/universities) ·
[MCP Setup Guide](https://mcp.hanbom.rhee.life/mcp-setup) ·
[API Metadata](https://data.hanbom.rhee.life/api/catalog)

The service also has an [additional hostname](https://mcp.hanbom.rhee.life/).
Both hostnames point to the same Worker. New MCP connections should use
`https://mcp.hanbom.rhee.life/mcp`; existing connections to
`https://data.hanbom.rhee.life/mcp` remain supported.

> **v3.0.0 — 2026-11-11 feature build-up milestone**
> 82 school RSS sources · 4 NEIS datasets · 12 university education
> functions · 78 read-only MCP tools. Ongoing bug fixes and maintenance
> remain welcome.

HANBOM DATA is an **unofficial, student-built** service and is not
operated by Hanbom High School, the Ministry of Education,
the Korean Council for University Education or the AI vendors.

## Features

| Module | Website | Official data |
|---|---|---|
| 한봄고등학교 RSS | [School dashboard](https://data.hanbom.rhee.life/) | 82 RSS boards in 23 menu categories |
| 나이스(NEIS) | [School data dashboard](https://data.hanbom.rhee.life/neis) | Meals, school calendar, high-school timetable and school information |
| 대학알리미 교육여건 | [University dashboard](https://data.hanbom.rhee.life/universities) | Six indicators, university-by-university and regional statistics (12 operations) |
| MCP connection | [ChatGPT / Claude guide](https://mcp.hanbom.rhee.life/mcp-setup) | Public, stateless, read-only remote MCP |

The web interface uses one global Pretendard GOV variable font stack (v1.3.9, dynamic subset) across all pages, native controls and native meal-card text. See the [typography development log](docs/PRETENDARD_GOV_2026-12-03.md).

The web interface is responsive and supports system/light/dark themes,
accessible native buttons, reusable pill components and keyboard navigation.

### 2026-12-03: Next.js web migration

All four web pages now use the Next.js App Router with dynamic rendering,
React components, and OpenNext on Cloudflare Workers. The existing REST
and MCP handlers remain in place. NEIS meal results use an unstacked, horizontally scrollable DOM poster gallery with warm gradients, optional photographs and text fallback. The original 21st.dev Fan Gallery source is retained but is no longer mounted for meals. See the [meal poster development log](docs/MEAL_POSTER_CAROUSEL_2026-12-03.md).

See the [development and deployment log](docs/NEXTJS_MIGRATION_2026-12-03.md)
for implementation details, verified build results, and interactive browser checks.

Reproducible installs use Node 24.22.1, npm 10.9.2 and the committed
npm lockfile. Production deployments run a dependency-security gate and
both-domain HTTP/MCP smoke checks. See [deployment](docs/DEPLOYMENT.md).

### New: University education conditions

The official [한국대학교육협의회_대학알리미 교육여건 현황_GW](https://www.data.go.kr/data/15158679/openapi.do)
service provides university comparisons and regional summaries for:

- Library budgets and campus library investments
- Dormitory admission capacity
- Income-producing basic-property burden ratio
- Income-producing basic-property holdings
- Student per-capita academic material purchases
- School grounds and buildings securing rates

The official documentation requires `schlId` and `svyYr` for university
comparison and `schlDivCd` for regional statistics. These are **provider
codes, not names**. Do not guess them. Every response provides the
original field keys and provider attribution; this project does not
invent indicator units or generate university rankings.

The developer key is stored **only as a Cloudflare Worker Secret**. A
two-hour edge cache reduces public call volume but does not impose a
global, account-wide request cap. The provider advertises a limited
development quota, so do not use this service for uncontrolled bulk
data harvesting.

## Remote MCP setup

| Setting | Value |
|---|---|
| Server name | `HANBOM Data MCP` |
| Recommended server URL | `https://mcp.hanbom.rhee.life/mcp` |
| Existing compatible URL | `https://data.hanbom.rhee.life/mcp` |
| Transport | Streamable HTTP |
| Authentication | None (current public, read-only service) |
| Tools | **78** total |

Follow the [ChatGPT and Claude connection guide](https://mcp.hanbom.rhee.life/mcp-setup)
for user-facing setup. Installed clients may need to refresh tool
discovery after adding new tools.

Use the full URL ending in `/mcp` when registering a client. Opening
either hostname's `/` in a browser displays the dashboard; a plain
`GET /mcp` returns HTTP 405 because MCP requests use JSON-RPC POST.
The additional hostname does not require existing clients to reconnect.

New university MCP tools:

- `get_university_education_catalog`
- `get_university_education_comparison`
- `get_university_education_region`
- `get_university_education_status`

The previous 74 RSS/NEIS tools and their names are preserved.

## Public REST API

`GET /api/university/meta` — university data dictionary, 6 metrics, 12 operations

`GET /api/university/status` — connection status without disclosing the key

`GET /api/university/query?scope=comparison&metric=library&schoolId=OFFICIAL_ID&year=2026`

`GET /api/university/query?scope=regional&metric=dormitory&schoolDivisionCode=OFFICIAL_CODE`

`GET /api/neis/meals`, `GET /api/neis/calendar`, `GET /api/neis/timetable`,
`GET /api/neis/school`, `GET /api/neis/today`

`GET /api/feed?category=...`, `GET /api/search?q=...&category=...`,
`GET /api/posts?shard=0&limit=all` (plus shard 1 and 2).

See [complete API documentation](docs/API_REFERENCE.md) for all parameters
and the original provider operation names.

## Architecture

`worker-next.mjs` is the configured Cloudflare Workers entrypoint. It dispatches between the Next.js/OpenNext web application and the REST/MCP handlers in `worker.mjs`.
The implementation is separated into:

- `catalog.mjs` and `config/rss-catalog-82.json` — 82 school RSS sources.
- `neis.mjs` — school-level NEIS Open Data proxy.
- `university.mjs` — university data proxy, 12 fixed operations, XML/JSON parsing.
- `app/` and `components/` — Next.js pages and React UI; `ui/` retains the earlier UI modules.
- `test/` — synthetic credentials and regression tests.
- `docs/` — API docs, architecture, milestones and original source catalogs.

See [Architecture](docs/ARCHITECTURE.md).

### Run locally

Requires Node.js 24.x and npm 10.9.2. Use Node 24.22.1 from `.node-version` for the recorded reproducible environment; `package.json` permits `>=24.0.0 <25`.

```sh
npm ci
cp .dev.vars.example .dev.vars
# Replace placeholder values in .dev.vars with your own development keys.
npm run check
npm run dev
```

Windows PowerShell: `Copy-Item .dev.vars.example .dev.vars`.

The generated journal JSON and integrated-history TSX are intentionally excluded from Git. After cloning and installing dependencies, run `npm run prepare:journal` before standalone TypeScript checks or opening the project for type checking in an IDE. `npm run dev` and `npm run build` automatically run this preparation through `predev` and `prebuild` respectively. Do not commit the generated files.

The local credentials file is ignored by Git. Do not copy another
person's key; obtain developer keys directly from the relevant
official API portals.

### Deploy

The production deployment uses **Cloudflare Workers Builds** connected
to the GitHub `main` branch. Its documented build command is `npm run check`, followed by `npm run deploy`. That deployment script runs the security gate, OpenNext build, Worker deployment and live verification. **No GitHub Actions are used.**

Repository maintenance commits are published through the GitHub REST
Git Data API. The `routes` array in `wrangler.jsonc` retains both
`data.hanbom.rhee.life` and `mcp.hanbom.rhee.life` as Custom Domains for
the same `mcp-for-hanbom` Worker. See [deployment operations](docs/DEPLOYMENT.md).

Before deployment, set two secrets on the target Worker:

- `NEIS_API_KEY`
- `UNIVERSITY_INFO_API_KEY`

The committed `wrangler.jsonc` contains only the binding names and
never their values.

## Reliability, security and data rights

The data sources are independently operated and can change, return no
data or become unavailable. Public RSS from school complaints or
counseling boards is redacted to limit unnecessary exposure of students'
personal details. Source-authenticated, official hostnames are pinned.

**Apache License 2.0 applies to this project's source code.**
Original education records, third-party logos, names and the Juache
font are governed by their respective publishers' rights; see
[NOTICE](NOTICE) and [LICENSE](LICENSE).

Read [SECURITY.md](SECURITY.md), [CONTRIBUTING.md](CONTRIBUTING.md),
[CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) and [CHANGELOG.md](CHANGELOG.md).

## Development history

The 2026-11-11 milestone completes the initial major feature build-up.
From here, the intended scope is **maintenance, bug fixes, accessibility
and security**, with further modules reviewed individually rather than
added by default.

- [Additional MCP hostname and compatible existing URL](docs/MCP_DOMAIN_ALIAS_2026-12-03.md)
- [University integration and build-up closure](docs/UNIVERSITY_MILESTONE_2026-11-11.md)
- [NEIS implementation log](docs/NEIS_INTEGRATION_2026-11-11.md)
- [82-feed school RSS milestone](docs/RSS_82_IMPLEMENTATION_2026-11-11.md)
- [UI component refactor](docs/PILL_COMPONENT_REFACTOR_2026-11-11.md)
- [Historical README (preserved)](docs/archive/README_PRE_V3.md)

**Maintainer:** Rheehose.

### 공개 데이터 캐싱

급식과 학사일정은 월 단위, 공식 사진은 주 단위, 시간표 및 대학 통계는 검증된 조회 조건 단위로 공유 캐시를 사용합니다. 갱신은 만료 후 조회 시 자동으로 처리합니다. [설계와 갱신 정책](docs/PUBLIC_DATA_CACHE_2026-12-03.md).
