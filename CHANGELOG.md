# Changelog

All notable changes to HANBOM DATA are documented here. The latest
release is a **feature build-up milestone**, not an end to maintenance.

## 2026-12-07 · README setup and current Worker routing

- Align local setup with the Node 24.x/npm 10.9.2 manifest and committed lockfile.
- Identify worker-next.mjs and the documented npm run deploy pipeline; link the existing integrated history.
- See [review and verification record](docs/README_REVIEW_2026-12-07.md). No product route or deployment configuration changes.

## 2026-12-03 · Durable public-data snapshots and monthly NEIS caching

- Store normalized meal and calendar snapshots by calendar month in a dedicated Workers KV namespace with local edge caching and automatic stale revalidation.
- Reuse snapshot data across day/week/month filters and REST/MCP; separate photo, timetable, school, university and RSS freshness policies.
- Retain privacy-sensitive RSS on local cache only and allow successful public reads to reuse browser caches. See [development journal](docs/PUBLIC_DATA_CACHE_2026-12-03.md).

## 2026-12-03 · Centered meal text and prioritized page data loading

- Normalize terminal meal punctuation and internal asterisk separators for display only, preserving original NEIS data.
- Center the entire meal list vertically and horizontally with symmetrical insets; retain the two-line scrolling footer.
- Add a shared, bounded, cancelable public GET cache, post-paint NEIS warm-up, progressive RSS loading and nonurgent result updates.
- Preserve manual university query requirements and provider limits. See [development journal](docs/NEIS_LOADING_ALWAYS_VISIBLE_2026-12-03.md).

## 2026-12-03 · Editorial development journal

- Introduce /development with date-grouped sticky contents, full Markdown records, shared light/dark/system appearance and global Pretendard GOV.
- Generate the reader's content and source hashes on every production build; verify every published record against both live hosts.
- See [implementation journal](docs/DEVELOPMENT_JOURNAL_2026-12-03.md).

## 2026-12-03 · Two-line meal footer and auto-scrolling text

- Preserve menu-title and date font metrics in two single-line rows; scroll only overflowing labels with soft alpha fades.
- Add reusable AutoScrollText composed with HoverText, reversible timed motion, manual input and reduced-motion handling.
- Preserve the main gallery, loading skeletons and always-visible side dishes; see the [development log](docs/NEIS_LOADING_ALWAYS_VISIBLE_2026-12-03.md).

## 2026-12-03 · Persistent NEIS loading layout and readable meal posters

- Render range-aware meal skeletons, summary cards and other result shapes before data arrives; retain matching data during refresh.
- Keep menus visible on every photo state with the existing 50% shade, and grow cards to fit all lines without nested scrolling.
- Extract reusable HoverText with simultaneous variable-font weight and 6% visual scaling, and shared loading primitives.
- See [development and validation record](docs/NEIS_LOADING_ALWAYS_VISIBLE_2026-12-03.md).

## 2026-12-03 · Official Hanbom meal photos

- Enrich NEIS meals with official school photos matched by date and meal type, excluding placeholder icons.
- Allow only the observed Hanbom school meal image path; keep text available if source or image loading fails.
- Support current and historical weeks through the school's observed date-form contract, validate returned dates and match by meal type; bound monthly source requests to three at a time.

## 2026-12-03 · Hanbom-only weekly meal queries

- Pin NEIS school identity to Hanbom High School; the summary requests the entire school week and keeps calendar/timetable on the selected day.
- Add previous/next/current week navigation and preserve explicit day/month queries.
- See [weekly meal and school photo integration log](docs/NEIS_WEEKLY_SCHOOL_PHOTOS_2026-12-03.md).

## 2026-12-03 · Centered composable meal carousel and variable-font motion

- Split the generic centered carousel, independent meal poster, and NEIS data binding into separate components.
- Center any fitting card group without losing the start of an overflowing track; use the real responsive gap for keyboard scrolling.
- Center all poster typography and animate each text line's actual variable-font weight independently; reserve bold metrics and respect reduced motion.
- Preserve the warm gradient and photo/fallback states; expand browser and unit regression coverage. See the [development log](docs/MEAL_POSTER_CAROUSEL_2026-12-03.md#11-후속-개편--가변-항목-중앙-정렬가변-폰트-마이크로인터랙션).

## 2026-12-03 · Warm meal poster carousel

- Replaced the stacked, rasterized meal gallery with adjacent rounded DOM cards and six warm gradient palettes.
- Added display-only allergy-marker cleanup, a main-dish heuristic, Korean weekday/day typography, optional photo with 50% shade, text fallback and accessible detail reveal.
- Removed the duplicated details section and gallery chrome; kept original NEIS nutrition, allergy and origin data in the API and the upstream Fan Gallery source unchanged.
- See the [development log](docs/MEAL_POSTER_CAROUSEL_2026-12-03.md).

## 2026-12-03 · Global Pretendard GOV typography

- Added a single global typography component and exact GOV font stack for all four pages, controls, headings, URL labels and third-party font utilities.
- Replaced Juache and mixed font stacks; preserved original Fan Gallery bytes.
- Added font-aware meal-card Canvas rendering with SVG fallback, pinned official dynamic-subset CSS and typography regression tests.
- See the [typography development log](docs/PRETENDARD_GOV_2026-12-03.md).

## 2026-12-03 · Build reproducibility, operational checks and security hardening

- Committed npm lockfile v3 and pinned Node/npm toolchain; restored build and dependency caching.
- Eliminated local-secret warnings without copying runtime secrets into the build environment; retained required-secret checks.
- Added both-host post-deploy HTTP/MCP checks and verified interactive NEIS gallery, responsive widths, query switching and theme persistence.
- Patched terser and ws through scoped overrides after npm audit reported seven linked vulnerability entries; candidate audit reported zero. Added a production security gate.
- See the [development log](docs/NEXTJS_MIGRATION_2026-12-03.md) for measurements and remaining upstream limits.

## 2026-12-03 · Dynamic Next.js web migration

- Migrated all four web pages to the Next.js App Router with dynamic SSR and React state.
- Integrated the original 21st.dev Fan Gallery for NEIS meals, preserving its component source exactly.
- Added an external SVG meal-data adapter and expandable nutrition/origin details.
- Preserved existing REST/MCP handlers and both Cloudflare custom domains through the custom Worker entrypoint.
- Verified 102/102 Node tests, Next.js compilation, TypeScript, and OpenNext production deployment. Interactive browser and post-deployment live API checks remain outstanding.
- See the [development log](docs/NEXTJS_MIGRATION_2026-12-03.md).

## 2026-12-03 · Additional MCP hostname

- Configured `mcp.hanbom.rhee.life` as an additional Custom Domain for
  the existing `mcp-for-hanbom` Worker, retaining `data.hanbom.rhee.life`.
- Set `https://mcp.hanbom.rhee.life/mcp` as the recommended address in
  the connection guide while preserving the existing `/mcp` endpoint.
- Documented the distinction between the browser dashboard at `/` and
  JSON-RPC POST requests to `/mcp` on either hostname.
- Updated deployment, API and architecture documentation, including
  the current public dashboard and paused Cloudflare Access setup.
- Preserved the 2026-11-10/11 implementation records with current-address
  notices. See the [domain development log](docs/MCP_DOMAIN_ALIAS_2026-12-03.md)
  for configuration and verification records.

## [3.0.0] — 2026-11-11 · Feature build-up milestone

- Integrated the Korean Council for University Education education
  conditions API (data.go.kr dataset 15158679).
- Supported six indicators and twelve read-only university/regional
  comparison operations, with exact original API names.
- Added `/universities` and the university REST API.
- Added four read-only MCP university tools.
- Registered `UNIVERSITY_INFO_API_KEY` as a Cloudflare Secret, separately
  from `NEIS_API_KEY`.
- Added provider-specific input validation, XML/JSON parsing,
  two-hour edge caching and safe error responses.
- Formalized an Apache-2.0 public OSS project with licensing, security
  and contribution guidance, API documentation and development logs.
- Existing RSS 82 boards and NEIS six-tool integration remain intact.

## [2.3.0] — 2026-11-11 · NEIS official open data

- Added school information, meal and nutrition data, academic calendar,
  high-school timetable and daily summary APIs.
- Added six read-only NEIS MCP tools.
- Cloudflare Secret for NEIS developer key; official J10 / 7531327
  Hanbom school identification.

## [2.2.x] — 2026-11-11 · MCP setup experience

- Published a ChatGPT/Claude MCP configuration guide, reusable logo
  pills and locally served SVG assets.
- Improved logo sizing and prevented unwanted control-label selection.

## [2.1.0] — 2026-11-11 · Accessibility and dark mode

- Added system/light/dark appearance settings and preference persistence.
- Componentized 129 RSS navigation pills and improved responsive layout.

## [2.0.0] — 2026-11-11 · Complete school RSS coverage

- Expanded to 82 official RSS boards from 23 school menu sections.
- Split large RSS aggregates into free-tier-safe 28/28/26 shards.
- Redacted potentially sensitive reporting and counseling titles.

See `docs/` for historical, date-stamped implementation records.
