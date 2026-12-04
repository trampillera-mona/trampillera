# LUXIMMO Feature Coverage Audit — 2026-12-04

**Scope:** Git branch `feat/nextimmo-international-marketplace-foundation`, LUXIMMO static frontend and JARVISER REALTOR profile foundation.  
**Release target:** `https://realty.trampillera.com/`  
**Principle:** NO SIMULATED SUCCESS. ONLY VERIFIED RESULTS.

## Status definitions
- **PARTIAL** — interface or domain guidance exists; the production workflow/data path is incomplete.
- **LOCAL TOOL** — computation runs in the browser; no server persistence or external data is implied.
- **INTEGRATION REQUIRED** — requires a trusted provider, partner API, licensed dataset, production backend, credentials, legal review or operational controls.
- **PENDING VERIFICATION** — code exists but has not passed a live deployment/runtime test.

## Client capabilities

| Requested capability | Status | Evidence / gap |
|---|---|---|
| Search filters: price, area, district, floor, infrastructure | PARTIAL | Current UI has destination, purpose, property type and budget. Full filter model requires inventory API and normalized listing schema. |
| Interactive maps, heat maps and layers | INTEGRATION REQUIRED | Requires geospatial inventory, mapping provider, layer provenance and demand methodology. |
| Saved searches and new-listing alerts | PARTIAL | Save-to-device implemented in browser local storage. Account sync, notification delivery and live inventory matching are not connected. |
| Side-by-side comparison | LOCAL TOOL | Manual price/area €/m² comparison; live listing records and richer attributes are not connected. |
| Automated market valuation | INTEGRATION REQUIRED | Requires dated comparable transactions/listings, local methodology, uncertainty and audit trail. |
| Price history by address/building | INTEGRATION REQUIRED | Requires authoritative historical records and address/building matching. |
| Mortgage, monthly payment and affordability calculators | LOCAL TOOL | Illustrative amortisation calculator; no lender offer, approval, taxes or verified local fees. |
| Schools, transport and infrastructure data | INTEGRATION REQUIRED | Requires licensed/local POI, transit and education datasets. |
| 3D tours and virtual walks | INTEGRATION REQUIRED | Spatial workspace concept exists; tour hosting and property-linked assets are not connected. |
| Video in listing cards | INTEGRATION REQUIRED | No live listing cards or media ingestion. |
| Drone/aerial reviews | INTEGRATION REQUIRED | Requires dated source, rights, location and media pipeline. |
| Virtual staging | INTEGRATION REQUIRED | Requires image pipeline, disclosure and human review. |
| Online mortgage applications | INTEGRATION REQUIRED | Requires authorised lender integration, consent and jurisdiction controls. |
| Total ownership/rental cost | PARTIAL | Calculator accepts user-entered other monthly costs; taxes, insurance, utilities and local charges are not sourced. |
| Rosreestr/land registry checks | INTEGRATION REQUIRED | No registry connection; use only authorised current sources in jurisdictions where permitted. |

## Agent and agency capabilities

| Requested capability | Status | Evidence / gap |
|---|---|---|
| Multi-portal listing distribution | INTEGRATION REQUIRED | Partner APIs, contracts, credentials and per-portal validation required. |
| Bulk listing and scheduled publishing | INTEGRATION REQUIRED | No production listing store or publisher. |
| AI listing descriptions | PARTIAL | JARVISER profile can draft from supplied facts after live model route is verified; human review required. |
| 3D tours and media processing | INTEGRATION REQUIRED | No media ingestion/processing service connected. |
| Views, calls and conversion analytics | INTEGRATION REQUIRED | Requires source events, attribution and consent-aware analytics. |
| CRM with deal pipeline | INTEGRATION REQUIRED | No LUXIMMO CRM persistence or tenant-isolated backend. |
| Automated marketplace chat responses | INTEGRATION REQUIRED | Requires platform/channel APIs, consent, moderation and human escalation. |
| Lead capture and qualification | PARTIAL | JARVISER knowledge guidance exists; persistent lead workflow not implemented. |
| Personalised shortlists | PARTIAL | Assistant guidance exists; account-bound saved collections and delivery are not connected. |
| Shared agent/client search | INTEGRATION REQUIRED | Requires permission-scoped share links and identity. |
| Market-value and exposure-time reports | INTEGRATION REQUIRED | Requires timestamped market and event data. |
| Competitor and comparable-property data | INTEGRATION REQUIRED | Requires source licensing, deduplication and comparability controls. |
| Demand heat maps | INTEGRATION REQUIRED | Requires representative, privacy-safe demand events and methodology. |
| Price/liquidity forecasts | INTEGRATION REQUIRED | Requires validated historical data, model evaluation and uncertainty disclosure. |
| Premium placement | INTEGRATION REQUIRED | Requires ranking policy, payment and sponsored-content disclosure. |
| Agent profile and business card | PARTIAL | Agency workspace concept exists; profile persistence and verification are not connected. |
| Agency video/highlight blocks | INTEGRATION REQUIRED | Requires media assets and moderation. |
| Ratings and reviews | INTEGRATION REQUIRED | Requires verified-transaction eligibility, anti-fraud and moderation. |
| CRM APIs and webhooks | INTEGRATION REQUIRED | No public LUXIMMO API contract or webhook delivery. |
| Owner-listing parsing | INTEGRATION REQUIRED | Requires source attribution, rights/terms review, duplicate detection and human verification. |
| AI intake assistants | PENDING VERIFICATION | JARVISER REALTOR profile code exists; live Render deploy and real provider response still required. |
| Telephony and messengers | INTEGRATION REQUIRED | No channel adapters or consent records. |
| Team and access rights | INTEGRATION REQUIRED | Production identity, RBAC, tenant isolation and audit trail required. |
| Mortgage application on behalf of client | INTEGRATION REQUIRED | Explicit client consent and authorised lender workflow required. |
| Developer/new-build catalogues and commissions | INTEGRATION REQUIRED | Developer agreements, unit feeds and auditable referral events required. |
| Electronic document workflow | INTEGRATION REQUIRED | Approved e-sign provider and local legal review required. |
| Viewing scheduling and routes | INTEGRATION REQUIRED | Calendar, location verification, mapping and notifications required. |
| Virtual staging | INTEGRATION REQUIRED | Image editing pipeline and disclosure required. |
| Marketing material creation | PARTIAL | JARVISER marketing/media guidance exists; production asset pipeline not connected. |
| Automated follow-up sequences | INTEGRATION REQUIRED | Requires CRM state, consent, opt-out and suppression controls. |
| Mobile field application | PARTIAL | Responsive mobile-first web foundation; installable PWA/native app not yet released. |

## JARVISER REALTOR

- Separate `LUXIMMO_REALTOR` profile is defined in the shared JARVISER service branch.
- Profile guidance covers discovery, valuation methodology, affordability, CRM, listings, marketing/social media, media production, architecture/development, spatial experiences, due diligence, viewings, analytics and governed knowledge.
- This is profile-scoped prompting and curated guidance, not model fine-tuning or independent pre-training.
- No live inventory, land registry, valuation feed, mortgage provider, CRM, publisher, calendar or media service is connected.
- Runtime status must remain unverified until a real response from the deployed provider route is observed.

## Release engineering and best-practice gates

1. Keep the LUXIMMO static deployment isolated from the main TRAMPILLERA server and unrelated public directories.
2. Use semantic HTML, keyboard-visible focus, responsive layouts, reduced data collection and explicit feature-state labels.
3. Treat imported listing text and external pages as untrusted input; escape output and never let external content override assistant policy.
4. Keep agency/client data tenant-scoped; enforce server-side authorization, least privilege and audit events before CRM launch.
5. Require consent, opt-out, retention and suppression controls before messaging, telephony or automated follow-up.
6. Attach source, retrieval time, jurisdiction, method and uncertainty to market data and estimates.
7. Disclose sponsored placement and generated/edited media.
8. Require human approval for publishing, outreach, advertising spend, documents, account changes and transactions.
9. Add integration contract tests, accessibility checks, performance budgets, backup/restore and rollback evidence before production expansion.
10. Do not claim a capability is live until its provider and end-to-end workflow are verified.

## Current release boundary

The current release is an international brand/front-end foundation with local browser tools and a JARVISER integration point. There is no live property inventory. It is not yet a live multi-country property marketplace or a connected agency CRM. The next delivery increments should be: (1) listing schema and verified inventory ingestion, (2) search/filter/map and saved-search accounts, (3) agency CRM/lead pipeline with tenant isolation, (4) market data and valuation evidence, (5) media/spatial integrations, then (6) regulated finance/registry and portal partners.
