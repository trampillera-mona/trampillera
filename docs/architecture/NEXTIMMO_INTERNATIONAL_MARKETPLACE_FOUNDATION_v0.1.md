# LUXIMMO International Property Marketplace — Foundation v0.2 (formerly NEXTIMMO)

**Brand:** LUXIMMO by TRAMPILLERA MEDIA  
**Former working name:** NEXTIMMO  
**Status:** Architecture foundation / implementation not yet verified  
**Target branch:** `feat/nextimmo-international-marketplace-foundation`  
**Runtime target:** Existing TRAMPILLERA Node.js + PostgreSQL application on Render  
**Product relationship:** LUXIMMO (formerly NEXTIMMO) is the real-estate domain application; HOPPER provides spatial/simulation capabilities; JARVISER provides consent- and policy-controlled assistance; TRAMPILLERA MEDIA is the publisher and TRAMPILLERA provides shared platform infrastructure.

## 1. Product objective

Build a full international real-estate marketplace and operating portal for discovery, listing, transactions support, agencies, developers, investors, property operations, and partner services. The portal must be responsive, multi-window, multilingual, and multimodal. "Full platform" is a staged delivery target, not a claim that every integration or regulated workflow is already implemented.

Core principles:
- No simulated success; only verified results.
- No fabricated listings, availability, ownership, valuation, transaction, identity, or partner connectivity.
- Separate verified facts, user-provided claims, imported data, estimates, and AI-generated suggestions.
- Human approval for consequential financial, legal, contractual, access-control, and publishing actions.
- Preserve the existing TRAMPILLERA production baseline and deploy only after review and explicit operator approval.

## 2. Twelve interface locales

Use the existing TRAMPILLERA locale catalog as the source of truth:
- EN — English (`en-US`)
- RU — Русский (`ru-RU`)
- SR — Srpski (`sr-RS`)
- DE — Deutsch (`de-DE`)
- FR — Français (`fr-FR`)
- ES — Español (`es-ES`)
- IT — Italiano (`it-IT`)
- PT — Português (`pt-PT`)
- ZH — Simplified Chinese (`zh-CN`)
- JA — 日本語 (`ja-JP`)
- KO — 한국어 (`ko-KR`)
- AR — العربية (`ar-SA`, RTL)

The locale selector alone is not proof of translation coverage. All static UI strings, validation, dialogs, notifications, help, onboarding, and accessibility labels need translation keys. CI must report missing keys for every locale. User-generated listing content retains its original language; translated variants record source locale, target locale, method, timestamp, and review status. Machine translations must be labelled until reviewed.

## 3. Multi-window workspace model

Provide a persistent application shell with:
- global navigation and workspace switcher;
- independently addressable workspaces;
- tabbed and multi-panel layouts;
- split view and detachable/floating panels where supported;
- per-user workspace layout persistence;
- deep links to records and saved searches;
- keyboard navigation and responsive mobile single-panel fallback;
- role- and tenant-aware visibility.

Initial workspaces:
1. Property Market — buy, rent, short stay, sell.
2. Property Detail — media, facts, documents, location, history, contacts.
3. Agency Workspace — agents, teams, leads, client relationships, tasks.
4. Developer & Projects — new developments, construction, units, project milestones.
5. Investment Desk — comparables, cash-flow assumptions, scenario analysis, portfolio views.
6. Property Management — occupancy, maintenance, inspections, service requests.
7. Global Market — countries, regions, cities, market datasets and filters.
8. Virtual Tours — image, video, panoramas, 360-degree and supported 3D assets.
9. Finance & Mortgage — information and partner hand-off; no unlicensed financial intermediation.
10. Legal & Documents — document vault and workflow tracking; no claim of legal advice or title verification.
11. Partner Network — agencies, developers, service providers and integrations.
12. Control Center — administration, moderation, audit, configuration and evidence.

JARVISER assistant is an optional cross-workspace companion, not a replacement for human authority.

## 4. Marketplace capabilities

### Discovery
- Search by country, region, city, neighbourhood, map bounds, property type, price, area, rooms, status, amenities and listing date.
- Saved searches, favourites, comparison, alerts and recently viewed items.
- Search result map and list views with accessible filters.
- Clear distinction between asking price, estimated value, fees, taxes and currency conversions.

### Listings
- Residential, commercial, land, new development, rental and short-stay listing types.
- Structured property attributes and flexible country-specific fields.
- Media galleries, floor plans, energy information where supplied, location precision controls.
- Listing lifecycle: draft, pending review, published, paused, expired, rejected, archived.
- Duplicate detection and moderation queue.
- Owner/agent authorization evidence and explicit verification status.

### Leads and agency operations
- Contact forms, inquiry inbox, lead assignment, follow-up tasks and status history.
- Consent and communication preferences.
- Tenant isolation and role-based access.
- No public exposure of private owner/tenant data.

### Property operations
- Maintenance requests, inspection records, occupancy events and service-provider assignments.
- Event history and evidence attachments.
- Optional IoT integrations only after provider authentication and data contracts are verified.

### Investment and analytics
- User-editable assumptions and scenario calculations.
- Comparable listings with provenance and timestamps.
- Forecasts clearly labelled as estimates, with assumptions and uncertainty.
- No guarantee of returns or investment outcomes.

### Media and spatial experiences
- Images, video, audio notes, floor plans, panoramas and 360-degree tours.
- HOPPER spatial records, coordinate systems, building/floor/unit graph, and 3D scene adapters.
- 3D and simulation outputs must be marked DEMO/UNVERIFIED until their data and runtime are tested.

## 5. Suggested domain model

Initial relational entities (final schema requires migration review):
- tenants, users, roles, permissions, memberships;
- countries, regions, cities, localities, currencies, locales;
- properties, property_units, property_attributes, property_locations;
- listings, listing_translations, listing_status_events;
- media_assets, documents, provenance_records;
- agencies, agents, developers, service_providers;
- leads, inquiries, contacts, saved_searches, favourites;
- appointments, tasks, maintenance_requests, inspections;
- projects, developments, project_units;
- market_observations, comparable_records, scenario_runs;
- integrations, webhook_events, consent_records;
- audit_events, moderation_cases, verification_checks.

Use stable IDs, foreign keys, indexes for search/filter dimensions, tenant scoping, migration rollback strategy, and explicit retention policies. Do not store payment-card data or identity documents without a separately approved compliance and security design.

## 6. Multimodal and AI boundaries

- JARVISER can parse text/voice requests, summarize records, assist search, compare supplied facts, draft messages and route approved tasks.
- Image understanding may extract candidate attributes but must not silently publish facts.
- OCR/document parsing results remain unverified until reviewed.
- Speech recognition and synthesis depend on browser/device or an explicitly configured provider; capability and consent must be visible.
- AI output must include source references where applicable and distinguish facts, estimates, and suggestions.
- Consequential actions require explicit user confirmation and server-side authorization.

## 7. Security, privacy and trust

- Tenant isolation and server-side authorization on every protected API.
- Secure sessions, CSRF/origin protections, rate limits and input validation.
- Audit events for publishing, moderation, permissions, exports and sensitive record access.
- Upload validation, malware scanning strategy, content-type and size limits, private object storage and signed access.
- Data minimization, retention/deletion policy, consent records and privacy notices.
- Encryption in transit and at rest using supported platform controls.
- Do not claim post-quantum protection until an approved cryptographic design is implemented and independently tested.
- Payment, mortgage, escrow, identity, e-signature and legal workflows require jurisdiction-specific partner and compliance review.

## 8. Internationalization and localization

The interface supports the twelve locales above. Country-specific listing schemas, units, date/number formats, address formats, currencies, legal disclosures and property terminology must be configurable. Currency conversion must use timestamped rates from a verified source and clearly show the original amount. Locale does not imply legal availability in a country.

## 9. Delivery phases and release gates

### Phase 0 — Foundation
- Inspect existing routes, database schema, authentication and deployment constraints.
- Create isolated feature branch and recovery checkpoint.
- Define design tokens, route map, domain contracts and migration plan.

### Phase 1 — Marketplace shell
- Responsive multi-window shell and navigation.
- Twelve-locale catalog integration and translation coverage tests.
- Public landing, search results, property detail and account entry.
- Seed only clearly labelled demo records in non-production preview.

### Phase 2 — Listings and discovery
- Property/listing schema and migrations.
- Search/filter/map/list, saved searches and favourites.
- Listing create/edit workflow and moderation lifecycle.

### Phase 3 — Agency and partner workspaces
- Tenant/agency membership, roles, leads, tasks and inquiries.
- Partner onboarding and verification status.

### Phase 4 — Multimodal media and HOPPER
- Secure media pipeline, floor plans, video and 360-degree assets.
- HOPPER spatial model integration behind a versioned adapter.
- Runtime evidence and reproducible simulation logs.

### Phase 5 — JARVISER
- Search assistant, listing summarization, comparison and drafting.
- Tool permissions, evidence provenance, confirmation gates and audit.

### Phase 6 — Transactions and external services
- Carefully scoped partner integrations for payments, mortgage, identity, e-signature and legal services.
- Enable each integration only after credentials, sandbox tests, jurisdictional review and operational monitoring.

### Phase 7 — Production readiness
- Accessibility, security, performance, localization and cross-browser tests.
- Database backup/restore rehearsal and migration rollback test.
- Staging smoke tests and operator-approved manual Render deployment.

## 10. Evidence labels

Every capability and important data record should use one of:
- REAL — verified in the relevant runtime or authoritative source.
- PARTIAL — implemented with explicit missing scope.
- DEMO — demonstration-only behavior or sample data.
- UNVERIFIED — claim or imported data not independently checked.
- NOT IMPLEMENTED — absent.
- UNKNOWN — not yet assessed.

Passing source tests does not prove production behavior. A live page does not prove external integrations. A listing does not prove ownership, availability, or legal title.

## 11. Existing platform integration and deployment boundary

The current TRAMPILLERA repository is a Node.js 22+ application with Express and PostgreSQL. The existing Render production service is `trampillera`, sourced from `trampillera-mona/trampillera`, branch `main`, root directory `app/`, Docker runtime, Frankfurt region. Auto-deploy is disabled. Preserve the current service and production database; use an isolated feature branch and preview/staging service for NEXTIMMO development.

Do not change production environment variables, database schema, or deploy production as part of the foundation work. Render production release remains a manual operator action after review.

## 12. Initial acceptance criteria

- All twelve locale identifiers match the existing catalog; Arabic RTL works.
- Translation coverage is measurable and CI fails on missing required keys.
- Every workspace has a stable route and access policy.
- Mobile layouts degrade to a usable single-window experience.
- Listing status and provenance are visible.
- Demo/sample data is visibly labelled.
- No fake transactions, ownership checks, payments, external connectivity, or AI actions are reported as successful.
- API tests cover tenant isolation and authorization.
- Database migrations are reversible or have a documented recovery procedure.
- Preview deployment is independently verifiable before production release.


## 13. LUXIMMO brand and Realtor assistant scope

The current product name is **LUXIMMO by TRAMPILLERA MEDIA**. The client and agency capability backlog, JARVISER Realtor knowledge-pack design, model/RAG integration gates and current frontend prototype boundary are maintained in `docs/architecture/LUXIMMO_JARVISER_REALTOR_PRODUCT_SCOPE_v0.2.md`. Treat that document as the current product-scope supplement; this foundation document remains the platform architecture baseline.
