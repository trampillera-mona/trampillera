# TRAMPILLERA UNIFIED COMPLETE

A single deployable application that serves the full TRAMPILLERA platform interface, the Control Plane, a shared HTTP API, and persistent PostgreSQL-backed registries.

## Routes

- `/` — full TRAMPILLERA Media / Unified Reality OS interface.
- `/control/` — authenticated Control Plane.
- `/city/` — ITY CITY module launcher and employee digital environment.
- `/moon-bay/` — MOON BAY FINANCIAL CENTRE and the Daisy City lunar-settlement concept explorer gateway.
- `/commerce/` — MBFC Commerce Desk catalogue preview linking existing TRAMPILLERA worlds and the isolated PAY LAB test service.
- `/magolamaq/` — MAGOLAMAQ STUDIO AI Film & Digital World Production workspace prototype.
- `/city/workspace/` — preserved employee workspace prototype.
- `/city/campus/` — Corporate Campus source application.
- `/city/multiverse/` — Corporate Multiverse source application.
- `/api/health` — database-aware health check.
- `/api/platform/status` — API/PostgreSQL registry availability summary; external integration health remains `UNKNOWN` until probed.
- `/api/analytics/counter` — aggregate public visitor and page-view counters.
- `/control/growth/` — authenticated Audience Intelligence and Growth Desk.
- `/go/:slug` — tracked campaign redirect with UTM attribution.
- `/api/modules` — public module inventory.
- `/api/control/*` — authenticated management API.

## Moon Bay and connected commerce

MOON BAY FINANCIAL CENTRE is presented as the commercial and administrative core inside the supplied MOON BAY DAISY CITY concept. The static `/moon-bay/` page links to the preserved 3D Daisy City source explorer and to `/commerce/`.

The Commerce Desk is a catalogue and discovery preview. It links existing products such as the Mars World Pack, ORIGAMI MAPS PLANNER and Polar Settlement. It does not create production orders, store customer records, set prices, or accept payments.

PAY LAB remains a separate protected Render service and isolated checkout experiment. Its testkit uses temporary in-memory orders and terminal state `SIMULATED`, never `PAID`. The public Commerce Desk does not proxy credentials or payment requests to PAY LAB. Real payment activation requires a separate review and explicit configuration.

## ITY CITY integrated environment

The ITY CITY entry route is a module launcher for four employee-facing experiences:

- `/city/workspace/` — personal workspace prototype and visual layout builder.
- `/city/campus/` — Corporate Campus spatial/organizational environment.
- `/city/multiverse/` — Corporate Multiverse, learning and world exploration.
- `/city/team/` — server-backed employee accounts, team missions, shared mission discussions (8-second visible-tab refresh), submissions and verified XP.

The two supplied Corporate Campus and Corporate Multiverse source snapshots are retained under `app/public/city/source/`. Their launchable copies use isolated IndexedDB database names and namespaced localStorage keys. The launcher uses same-origin iframe isolation for the full-page source applications.

Team identity and mission state are stored in PostgreSQL. Administrators manage employee accounts, publish missions, review submissions and verify XP at `/control/team/`, linked from the existing Control Plane. Employee passwords use salted scrypt hashes and employees must replace one-time temporary passwords on first sign-in. XP is awarded only when an administrator verifies a submitted result.

This is a functional first collaboration loop, not a complete HR or project-management platform. Email invitations, attachments, WebSocket presence, multi-level approvals, configurable fine-grained permissions, external evidence integrations and server-synchronized personal workspace layouts are not included. Mission notes are self-reported and administrator-reviewed. XP is a learning and collaboration mechanic, not an employee performance or compensation metric.

## Architecture

The application is a single Node.js service. It serves both preserved interfaces and exposes the API consumed by the Control Plane. PostgreSQL stores modules (including the registered audience.growth capability), connectors, model providers, audit events, consent-based pseudonymous visitor aggregates, page views, and promotion campaign events. Docker Compose starts the application and database together.

The target logical architecture is a **Federated Multi-Core Intelligence Architecture**: JARVISER coordinates governed specialist cores (including research, execution/resource, verification, security and product-domain cores) through versioned contracts. This is a target architecture, not a claim that a multi-core runtime is already deployed. The current deployment remains one Node.js service with PostgreSQL; see [the multi-core architecture specification](docs/architecture/TRAMPILLERA_FEDERATED_MULTI_CORE_INTELLIGENCE_ARCHITECTURE_v1.0.md) and [core manifest schema](schemas/federated-core-manifest-v1.schema.json).

The uploaded source HTML files are preserved byte-for-byte in `originals/`. The deployed platform page has one intentional navigation adjustment so its administrator shortcut opens `/control/`. The Control Plane preview is connected to authenticated API calls and persistent server-side data. Its status badge changes to `AUTHENTICATED · LIVE DATA` only after the server confirms the session.

## Quick start (Docker)

1. Install Docker Engine and the Docker Compose plugin.
2. Copy `.env.example` to `.env`.
3. Generate secrets with `sh scripts/generate-secrets.sh`, then place the generated values in `.env`. Use a unique administrator password.
4. Start the application:

   ```sh
   docker compose up -d --build
   docker compose ps
   docker compose logs -f app
   ```

5. Open `http://localhost:3000/`, `http://localhost:3000/control/`, and `http://localhost:3000/city/`.
6. Sign in to Control Plane using `ADMIN_PASSWORD` from `.env`.

For production HTTPS, point your domain to the host, set `TRAMPILLERA_DOMAIN`, `COOKIE_SECURE=true`, and `TRUST_PROXY=true` in `.env`, then start the optional Caddy ingress with `docker compose --profile edge up -d caddy`. Caddy obtains and renews certificates automatically.

## Local development

Requirements: Node.js 20+, PostgreSQL 15+.

```sh
cd app
npm install
# Set DATABASE_URL, ADMIN_PASSWORD and SESSION_SECRET in your shell.
npm run dev
```

## Audience intelligence and promotion

The public portal offers optional, consent-based first-party audience measurement. After explicit opt-in, a random browser token is stored locally and only an HMAC-derived identifier is stored server-side. Raw IP addresses and full referrer URLs are not stored; only the referrer hostname, page path, UTM source/medium/campaign and timestamps are recorded. Visitors can choose Essential only and continue using the site. The Control Plane links to `/control/growth/`, where administrators can review traffic, sources and tracked promotion campaigns. Campaign links count redirects and attributable page views; this module does not purchase ads, publish content, send newsletters, or claim conversions.

## Security and deployment notes

- Change all example secrets before exposing the service to the internet. Set `COOKIE_SECURE=true` when serving over HTTPS; keep it `false` only for local HTTP development.
- Use HTTPS through a trusted reverse proxy or managed ingress. Do not expose PostgreSQL publicly.
- The application port is bound to localhost; public traffic should enter through the optional Caddy HTTPS ingress. Set `TRUST_PROXY=true` only when Caddy or another trusted reverse proxy overwrites forwarding headers.
- The AI adapter is provider-neutral at the application boundary and defaults to Qwen Model Studio. Configure `AI_PROVIDER=qwen`, `QWEN_API_KEY`, `QWEN_API_URL`, and optionally `QWEN_MODEL`; the API key remains server-side.
- OpenAI is an optional alternative with `AI_PROVIDER=openai`, `OPENAI_API_KEY`, and optional `OPENAI_API_URL` / `OPENAI_MODEL`. The adapter supports OpenAI Responses and Chat Completions endpoints.
- AI requests are rate-limited, time-bounded, and logged without storing prompts or completions. A missing provider key or endpoint returns an explicit configuration state.
- The preserved platform uses Tailwind's browser CDN runtime, so the Content Security Policy allows inline scripts and `unsafe-eval` for compatibility; a production-hardening pass should replace that runtime with a locally compiled stylesheet.
- Connector validation checks HTTPS URL syntax only; it does not claim external connectivity or perform outbound requests.
- The Control Plane requires administrator authentication. The public platform interface remains accessible.
- Back up the `trampillera_pgdata` Docker volume regularly.

## Licensing and community distribution

The software code in this repository is released under the MIT License; see [LICENSE](./LICENSE). This is intentional: developers may inspect, copy, modify, self-host, and redistribute the code, including in commercial projects, provided they comply with the license notice requirements.

The MIT License does **not** grant permission to use the TRAMPILLERA name, logos, product marks, domain identity, or other brand identifiers as if a fork or derivative project were an official TRAMPILLERA release. See [TRADEMARKS.md](./TRADEMARKS.md) for the brand-use rules.

When publishing a modified or independently hosted version:
- retain the applicable copyright and MIT license notices;
- clearly identify your version as modified or independently maintained;
- do not imply that TRAMPILLERA endorses, operates, certifies, or supports it;
- do not use TRAMPILLERA branding as the name or identity of your own product without written permission.

This repository currently contains one deployable application; it does not yet define a separately licensed proprietary Core or paid Community/Enterprise edition. Any future closed-source modules, hosted services, or commercial add-ons must be clearly separated by file/module scope and accompanied by their own license terms before distribution.

Third-party dependencies and assets may have their own license terms. Those terms remain applicable and are not replaced by this repository's MIT License.

## Community and responsible disclosure

- [CONTRIBUTING.md](./CONTRIBUTING.md) — contribution workflow, attribution, forks, and commercial redistribution.
- [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md) — expectations for respectful project participation.
- [SECURITY.md](./SECURITY.md) — private vulnerability reporting and responsible disclosure.

## Community distribution

The public community guide is available at [trampillera.com/community](https://trampillera.com/community/). It explains the open distribution model, independent forks, attribution, brand boundaries, and contribution routes.

## Verification

Run `sh scripts/check.sh` for JavaScript syntax checks, AI provider adapter unit tests and source-preservation checks. After deployment, verify `/api/health`, `/`, `/control/`, `/city/`, `/city/campus/`, and `/city/multiverse/`. A healthy container alone does not prove every external integration is configured.


## Architecture, research portfolio and release records

The canonical technical documentation index is [docs/architecture/README.md](docs/architecture/README.md). The MAGOLAMAQ STUDIO master architecture is documented in [MAGOLAMAQ_STUDIO_MASTER_SPECIFICATION_v1.0.md](docs/architecture/MAGOLAMAQ_STUDIO_MASTER_SPECIFICATION_v1.0.md). It links the platform architecture, federated-module specification, source-based module inventory, JARVISER provider contract, language/voice audit, and Audience Intelligence & Growth design.

The wider project portfolio and implementation boundaries are recorded in [TRAMPILLERA Ecosystem Portfolio — 2026-11-25](docs/architecture/TRAMPILLERA_ECOSYSTEM_PORTFOLIO_2026-11-25.md). Separate prototypes and research initiatives are not automatically modules of this deployed application.

The current recovery point, source baseline, known capability limits, and operator-controlled Render release procedure are recorded in [Release Baseline & Recovery — 2026-11-25](docs/architecture/audit/TRAMPILLERA_RELEASE_BASELINE_AND_RECOVERY_2026-11-25.md).

**Release rule:** a Git recovery branch is not a database backup; a passing source test is not a production smoke test; a visible module is not proof of execution. Render deployment remains manual and requires an explicit operator decision.


## NYAM-NYAM — Melaka & Southeast Asia 3D Discovery Map

The NYAM-NYAM discovery map is an existing **vanilla HTML/CSS/JavaScript + MapLibre GL JS** module inside the main application. It is not a separate React, TypeScript, or Vite application. Its current default data source is GeoJSON; PMTiles manifest loading is optional and remains inactive unless a manifest URL is explicitly configured on the map container.

### Relevant repository paths

```text
app/public/nyonya/nyam-nyam/prototype/
  index.html                 # Existing map page
  map.js                     # MapLibre map and layer integration
  map-helpers.js             # Dependency-free helpers and manifest loader
  data/
    discovery-pins.geojson   # Current demo/unverified discovery fixture
tests/
  discovery-map.test.js      # Node built-in test suite
.github/workflows/
  nyam-nyam-map-tests.yml    # Map helper tests (Node 22)
  publish-tiles.yml          # PMTiles build, verification and guarded R2 upload
scripts/nyam-nyam/
  build-sea-pmtiles.sh       # Local basemap extract + discovery pins build
  smoke-test-pmtiles.sh      # Basic HTTP byte-range smoke test
  smoke-check-pmtiles.sh     # Strict CORS / Range / ETag smoke test
infra/
  r2-cors.json               # R2 CORS policy template
  nginx-pmtiles.conf         # Nginx static byte-range serving template
  README.md                  # PMTiles hosting preparation and safeguards
```

### Local development and tests

Requirements: Node.js 22+ for the map test workflow; `curl`, `tippecanoe`, and the `pmtiles` CLI are additionally required for the local tile-build script.

Run the map helper tests from the repository root:

```sh
node --test tests/discovery-map.test.js
```

The main application has its own package manifest under `app/`. To run the existing application locally:

```sh
cd app
npm install
npm run dev
```

This starts the existing Node.js application in watch mode. There is no standalone NYAM-NYAM `npm run build` or `npm run dev` Vite target, and no React entry point is required.

### Build PMTiles locally

The local build script creates two archives: a Southeast Asia basemap extract and a vector archive containing the discovery pins. It downloads the selected Protomaps source archive, so a network connection and a valid source archive are required.

From the repository root:

```sh
bash scripts/nyam-nyam/build-sea-pmtiles.sh
```

Optional environment variables:

- `SEA_BBOX` — extraction bounds; default `92.0,-11.5,141.5,28.5`.
- `MIN_ZOOM` — discovery-pins minimum zoom; default `3`.
- `MAX_ZOOM` — maximum zoom; default `15`.
- `PMTILES_BUILD_DATE` — Protomaps source archive date in `YYYYMMDD`; default is yesterday (UTC).
- `PMTILES_SOURCE_URL` — override the Protomaps source archive URL.

Output directory: `dist/nyam-nyam/tiles/`. The script runs `pmtiles verify` on both generated archives. Building locally does not publish them or activate them in the live map.

The GitHub Actions workflow `.github/workflows/publish-tiles.yml` separately builds and verifies the discovery-pins archive from the repository GeoJSON, then stores it as a 14-day workflow artifact. This workflow does not build the regional basemap.

### Cloudflare R2 publication

The workflow only attempts R2 publication when all of the following GitHub repository settings are present:

| Name | GitHub setting | Purpose |
| --- | --- | --- |
| `CLOUDFLARE_API_TOKEN` | Secret | Cloudflare API token with the required R2 object-write permissions |
| `CLOUDFLARE_ACCOUNT_ID` | Secret | Cloudflare account ID |
| `CLOUDFLARE_R2_BUCKET` | Variable | Existing destination bucket name |
| `NYAM_PMTILES_PUBLISH_ENABLED` | Variable | Must be exactly `true` to enable publication |

The workflow does not create an R2 bucket, configure a public custom domain, or store credentials in the repository. Configure bucket access and CORS separately using the template in `infra/r2-cors.json`. Never place credentials in source files or commit them.

**Publication safety gate:** the workflow refuses to publish while any source feature is marked `demo: true` or is not explicitly `verified: true`. The current sample pins are demo/unverified, so the expected result is a successful build and verification with R2 publication skipped. Do not remove this gate merely to make a demo catalog public.

If publication is later enabled with an approved dataset, versioned archives receive a one-year immutable cache policy and `tiles/latest.json` receives a five-minute cache policy. A manifest is not proof that the map is using the archive: the map still requires an explicit `data-manifest-url` configuration and successful browser-side verification.

### Post-publication HTTP checks

For a basic byte-range check:

```sh
PMTILES_URL="https://YOUR-PUBLIC-HOST/path/archive.pmtiles" \\
ORIGIN="https://trampillera.onrender.com" \\
sh scripts/nyam-nyam/smoke-test-pmtiles.sh
```

For the stricter CORS, byte-range, ETag, and conditional-request check:

```sh
bash scripts/nyam-nyam/smoke-check-pmtiles.sh \\
  "https://YOUR-PUBLIC-HOST/path/archive.pmtiles" \\
  "https://trampillera.onrender.com"
```

The strict check expects a successful CORS preflight, HTTP `206` for a byte-range request, a browser-visible ETag, HTTP `206` for a matching `If-Match`, and HTTP `412` for a stale `If-Match`. A passing HTTP check does not by itself prove PMTiles archive integrity or successful MapLibre rendering; the archive must also pass `pmtiles verify` and be tested in the browser.

### Current operational status

- Existing map implementation: **LIVE** as part of the main application.
- GeoJSON sample data: **ACTIVE**, demo/unverified.
- PMTiles helper and manifest loader: **IMPLEMENTED**, optional.
- Automated discovery-pins archive build and verification: **IMPLEMENTED**.
- R2 bucket and public archive URL: **NOT CONFIGURED / NOT VERIFIED**.
- Browser map switch to a published PMTiles archive: **NOT ACTIVE / NOT VERIFIED**.

Keep GeoJSON as the fallback and active source until a real archive is published and the complete browser path is verified. See [infra/README.md](infra/README.md) for hosting templates and further operational details.
