# TRAMPILLERA Developer Stack Matrix

Status: working engineering guidance; select the smallest compatible stack for each workload.
Last reviewed: 2026-12-02.

## Core platform rules

- GitHub is the source of truth for code, branches, reviews and release history.
- Render is the deployment and runtime platform.
- Prefer the existing platform stack before adding a framework or service.
- A new dependency must solve a concrete requirement and include a maintenance/security reason.
- Do not introduce a second deployment provider or an unnecessary parallel application.
- A feature is not complete until its behavior is tested and its runtime status is verified.
- Keep secrets server-side; never ship credentials, signing keys or private wallet material to browser code.

## Stack selection by application type

| Workload | Preferred starting stack | Data / runtime | Add only when justified |
|---|---|---|---|
| Landing page / editorial page | HTML, CSS, JavaScript | Existing Express static delivery | Component framework only for substantial interactive UI |
| Existing TRAMPILLERA web module | HTML/CSS/JS first; reuse current UI conventions | Node.js 22+, Express 5, Render | React/Vue only when a module genuinely needs a component application |
| Transactional web application | Existing frontend + Express API | PostgreSQL via pg | Queue/worker for durable asynchronous workloads |
| Public/private REST API | Node.js + Express, schema validation and rate limits | PostgreSQL; Render | Separate service only for isolation or scaling |
| AI / agent orchestration | Existing JARVISER core and provider adapters | Node.js service; provider APIs; auditable records | Python service for model/data libraries that materially require it |
| Data science / forecasting | Python when scientific ecosystem is required | PostgreSQL + reproducible datasets | Dedicated compute job/worker; never embed unbounded work in web requests |
| Scheduled ingestion / monitoring | Existing scheduled script first | Render cron or controlled worker | Queue when retries, concurrency or back-pressure are required |
| Media processing | Existing Node pipeline and Sharp | S3-compatible object storage where configured | Dedicated worker for heavy/transcoding workloads |
| Mobile application | API-first backend; choose native or cross-platform per device requirements | Existing API + PostgreSQL | React Native / Flutter only when a real mobile product is approved |
| 2D/3D browser experience | WebGL/WebGPU-compatible browser stack; reuse existing engine | Browser client + existing APIs | Three.js/Babylon.js or a specialist engine based on actual rendering needs |
| GIS / digital twin | Standards-based GIS/BIM/IoT ingestion; separate domain model | PostgreSQL/PostGIS when spatial queries are required | Python geospatial workers; 3D runtime such as ARTMER where required |
| Financial ledger / capital controls | Node.js API + PostgreSQL transactions | Append-only financial events, reconciliation and audit | Dedicated custody/payment integrations only after provider and legal review |

## Current TRAMPILLERA baseline (verified from repository files)

- Runtime: Node.js >=22; package uses ES modules.
- Web server: Express 5.1.0.
- Database client: pg 8.16.3; PostgreSQL is already a platform dependency.
- Security: Helmet, cookie-session, express-rate-limit and same-origin checks are already used.
- Migrations: immutable, numbered SQL migrations in app/migrations/, protected by checksums and a PostgreSQL advisory lock.
- Static modules: served from app/public/ by Express.
- Deployment target: Render.

## JARVISER CAPITAL stack decision

Use the existing Node.js + Express + PostgreSQL stack. Keep the first interface as static HTML/CSS/JS. Put all financial writes behind authenticated server APIs and PostgreSQL transactions. Use the existing migration runner; do not create a second schema manager. JARVISER Reactor is an analysis/provider layer, not a wallet signer or source of truth for balances.

## Engineering acceptance rule

A technology choice is accepted only when its owner, purpose, data boundary, failure mode, test strategy and operational cost are documented. Avoid speculative microservices and framework migrations.
