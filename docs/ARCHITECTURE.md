# Architecture — HANBOM DATA v3.0

HANBOM DATA is a read-only Cloudflare Worker that serves an SSR website,
public REST endpoints and a stateless Streamable HTTP MCP server.

## Data flow

| Public entrypoint | Purpose |
|---|---|
| `https://data.hanbom.rhee.life` | Existing dashboard, REST and `/mcp` endpoint |
| `https://mcp.hanbom.rhee.life` | Additional hostname; recommended new MCP connections use `/mcp` |

Both Custom Domains route directly to the same `mcp-for-hanbom` Worker.
`worker.mjs` selects handlers by pathname, so `/` renders the dashboard,
`/api/*` serves REST data and `POST /mcp` handles MCP JSON-RPC on either
hostname. Adding the hostname does not introduce another Worker or a
redirect between hosts.

| Data module | Official upstream | Edge cache |
|---|---|---|
| `catalog.mjs` | 82 school RSS sources in 23 menus | 180 seconds |
| `neis.mjs` | NEIS school, meals, schedule and timetable APIs | 5 minutes |
| `university.mjs` | University education conditions, 12 operations | 2 hours, at most one upstream call per request |

`ui/` provides reusable pills, theme switching and provider pages;
`test/` provides provider mocks and regression checks. Provider keys are
read from the `NEIS_API_KEY` and `UNIVERSITY_INFO_API_KEY` Worker Secrets.

## Responsibility boundaries

| Module | Responsibility |
|---|---|
| `worker.mjs` | Routing, MCP registry, HTML output, status |
| `catalog.mjs` | Verbatim, immutable school RSS source definitions |
| `neis.mjs` | Restricted NEIS proxy and normalized school data |
| `university.mjs` | Fixed university data routes, XML parsing, input limits, secret isolation |
| `ui/` | Server-rendered accessible HTML/CSS + lightweight event handlers |
| `test/` | Synthetic keys, mocked upstream responses, compatibility assertions |

## API security

- The Worker has two production secret bindings. Neither is in Git.
- The upstream origin and operation are chosen exclusively from hardcoded
  official provider definitions; no arbitrary endpoint or host input.
- HTTP redirection is blocked. Timeouts and input-size caps are applied.
- No raw credential-bearing external URL is returned to public clients.
- The university proxy allows page 1–10 with up to 50 records per page.
- University calls are cached for 7,200 seconds per Cloudflare edge location.
  This is an optimization; it is **not** a global hard quota guarantee.
- The existing 82 RSS sources are fetched in 3 shards (28/28/26).
- Student-report and counseling RSS metadata is redacted in public results.

## Deployment

Cloudflare Workers Builds observes the GitHub `main` branch.
`npm run check` runs JavaScript syntax checks and unit tests, followed
by `wrangler deploy`. GitHub Actions are intentionally **not used**.

Maintenance changes are committed through the GitHub REST Git Data API.
Both production hostnames are declared in `wrangler.jsonc` with
`custom_domain: true`; `workers_dev` and `preview_urls` remain disabled.
The dashboard, REST and MCP are public. The earlier Cloudflare Access
applications remain paused on a separate, inactive hostname.

The app must have `NEIS_API_KEY` and `UNIVERSITY_INFO_API_KEY` configured
as Cloudflare Secrets (`wrangler.jsonc` contains names, not values).

## MCP client compatibility

New connections should use `https://mcp.hanbom.rhee.life/mcp`.
Existing connections to `https://data.hanbom.rhee.life/mcp` remain valid
without changing transport or authentication. The `/` dashboard URL is
not the JSON-RPC endpoint. See the [domain development log](MCP_DOMAIN_ALIAS_2026-12-03.md).

All legacy RSS/NEIS tool names remain stable. University integration adds
four new read-only tools to the existing registry. A client that has cached
the earlier tool list may need to reconnect or refresh tool discovery.

## Data provenance

The source code is Apache 2.0, but source data, service logos and font
rights are controlled by their respective providers; see NOTICE.
