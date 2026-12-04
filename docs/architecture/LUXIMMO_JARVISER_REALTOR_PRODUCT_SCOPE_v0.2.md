# LUXIMMO by TRAMPILLERA MEDIA — Product Scope v0.2

**Previous working name:** NEXTIMMO  
**Product status:** Frontend foundation + JARVISER Realtor knowledge-panel prototype  
**Release status:** Draft / preview only  
**Operating principle:** NO SIMULATED SUCCESS. ONLY VERIFIED RESULTS.

## 1. Brand and product position

LUXIMMO is the international real-estate marketplace and professional operating environment by TRAMPILLERA MEDIA. It serves buyers, renters, sellers, owners, agents, agencies, developers and investors.

Brand hierarchy:
- **LUXIMMO** — customer-facing real-estate product.
- **by TRAMPILLERA MEDIA** — publisher and product ecosystem.
- **JARVISER Realtor** — optional real-estate intelligence assistant embedded in LUXIMMO.
- **TRAMPILLERA** — shared platform, identity, infrastructure and governance layer.
- **HOPPER** — spatial/3D adapters when connected and verified.

The former NEXTIMMO name remains in source history and internal migration references only; new public-facing copy uses LUXIMMO.

## 2. Client workspace

### Discovery and navigation
- Extended filters: transaction type, price, area, region/district, floor, rooms, property type, condition and amenities.
- Interactive map with optional layers and demand heat maps.
- Saved searches, favourites and alerts for newly matching listings.
- Side-by-side property comparison.
- Clear location-precision and listing-status indicators.

### Valuation and intelligence
- Automated market-value estimates with comparable evidence, date, methodology and confidence range.
- Price history by address/building only when a dated source feed exists.
- Mortgage, monthly-payment and affordability calculators with editable assumptions.
- Total cost of ownership/renting, including known taxes, fees, insurance, utilities and service charges.
- Context layers for schools, transport, healthcare, retail and other amenities.
- Asking prices must not be presented as completed transaction prices.

### Visual property experience
- 3D tours, 360-degree walkthroughs and floor plans.
- Video in listing cards.
- Drone/aerial media with capture date and provenance.
- Virtual staging with visible AI/edited-media disclosure.
- Media records carry property/unit linkage, source, date and review state.

### Finance and transactions
- Mortgage enquiry and authorised provider hand-off.
- Full ownership/rental cost worksheet.
- Registry-data checks through jurisdiction-approved sources only.
- Shared search and shortlists with an agent.
- Electronic documents and signatures through approved providers.
- No mortgage approval, title verification, legal conclusion or completed transaction is claimed without provider evidence.

## 3. Agent and agency workspace

### Listing operations
- Listing lifecycle, bulk editing and scheduled publishing.
- AI-assisted descriptions based only on supplied/verified attributes.
- Media processing and 3D-tour attachments.
- Multi-portal distribution adapters, enabled only with partner API access and agreements.
- Views, enquiries, calls and conversion analytics only from connected event sources.

### CRM and leads
- Tenant-isolated CRM with configurable pipeline.
- Lead capture, consent, qualification, assignment, notes and follow-up tasks.
- Personalised property collections and client-shared searches.
- Chat responses and messaging automation only after channel integration, consent and human escalation rules.
- Contact data and private client records must never leak across agencies.

### Market and negotiation intelligence
- Comparable-property reports and listing-duration metrics.
- Competitor and supply analysis from timestamped sources.
- Demand heat maps with methodology and geographic coverage.
- Price/liquidity scenarios labelled estimates, with assumptions and uncertainty.
- Human agent remains responsible for negotiation and client advice.

### Promotion and agency identity
- Agency profile, agent biography and contact card.
- Premium placement and sponsored recommendation slots with explicit disclosure.
- Agency media/video blocks.
- Review and rating workflow with anti-fraud and moderation controls.

### Automation and integrations
- Versioned APIs and webhooks for CRM integrations.
- Owner-listing discovery/parsing with source attribution, duplicate detection, terms review and manual verification.
- JARVISER intake assistants.
- Telephony and messenger adapters.
- Team management, role-based permissions and audit trail.
- No automated outreach or portal publishing without explicit agency policy and approval.

### Deals and developments
- Mortgage referral workflow on behalf of a client, subject to consent and provider rules.
- Developer/new-build catalogue, units, milestones and referral attribution.
- Commission records only where contracts and source events support them.
- Electronic document workflows through approved providers.
- Viewing calendar, participant confirmation and route planning from verified locations.

### Additional tools
- Virtual staging and marketing-material generation with disclosure.
- Follow-up sequences with opt-out and consent enforcement.
- Mobile-first agent workspace / installable web app before any native mobile app commitment.

## 4. JARVISER Realtor — domain intelligence design

JARVISER Realtor is an optional cross-workspace assistant. It supports human decisions; it does not replace the client, agent, licensed mortgage provider, lawyer, notary, surveyor or editor.

### Knowledge pack v0.1
The first curated domain pack covers:
1. Property discovery and search.
2. Valuation methodology and comparables.
3. Mortgage affordability and recurring costs.
4. Agency CRM and lead qualification.
5. Listing lifecycle and multi-portal publishing.
6. Property media, 3D tours and virtual staging.
7. Documents, title checks and jurisdictional compliance.
8. Viewings, routes and shared client workflows.

### Model architecture
- Retrieval-augmented generation (RAG) over versioned, source-labelled real-estate knowledge.
- Provider/model abstraction through the central JARVISER gateway; no vendor-specific coupling in the UI.
- Separate system policy, knowledge corpus, retrieval index, conversation context and tool permissions.
- Country packs for address conventions, units, transaction vocabulary, disclosures and permitted data sources.
- Evaluation set for factuality, citation coverage, uncertainty, privacy, prompt injection and refusal boundaries.
- Fine-tuning is a later, evidence-based option; curated knowledge and retrieval are not to be described as model pre-training or fine-tuning.

### Guardrails
- Separate verified facts, user-provided claims, imported data, estimates and generated suggestions.
- No fabricated listings, availability, ownership, registry results, valuations, lender approvals, legal conclusions or transactions.
- Require source/date/region for market claims.
- Public data only in the initial pilot; no confidential documents or private CRM records until access controls and retention are approved.
- Human confirmation for publishing, outreach, lead reassignment, document sending and any consequential action.
- Model/provider identity and runtime connection state must be visible.
- If no model is connected, show the knowledge-pack preview state; never fabricate an AI response.

### Current implementation boundary
The current Realtor panel is a frontend prototype with curated keyword retrieval from a small embedded knowledge pack. It is **not** a connected language model, fine-tuned model, RAG service, property-data feed or CRM integration. The panel explicitly displays this limitation.

## 5. Delivery sequence and evidence gates

| Stage | Scope | Release evidence |
|---|---|---|
| 0 | Brand foundation and assistant panel | Responsive UI, accessibility checks, no false integration claims |
| 1 | Listing/search data model and filters | Migration review, API tests, tenant isolation |
| 2 | Map, saved searches, comparison and alerts | Geospatial source, alert delivery and end-to-end tests |
| 3 | Agency CRM, leads and listing lifecycle | RBAC, consent, audit, CRUD and workflow tests |
| 4 | Media, video, 360° and 3D adapters | Upload security, asset provenance, device/browser QA |
| 5 | Market intelligence and calculators | Source timestamps, reproducible calculations, uncertainty labels |
| 6 | JARVISER Realtor model/RAG integration | Connected provider evidence, curated corpus, retrieval evaluation, red-team tests |
| 7 | Mortgage, registry, messaging, e-sign and portal partners | Jurisdiction review, credentials, sandbox tests, contracts and monitoring |
| 8 | Production readiness | Accessibility, security, performance, backup/restore, rollback and operator approval |

## 6. Evidence labels

Every feature and data record must carry a meaningful state:
- **REAL** — verified in the relevant runtime or authoritative source.
- **PARTIAL** — implemented with explicit missing scope.
- **DEMO** — demonstration-only behavior or sample data.
- **UNVERIFIED** — claim or imported data not independently checked.
- **NOT IMPLEMENTED** — absent.
- **UNKNOWN** — not yet assessed.

A visible interface does not prove a backend exists. A provider configured in code does not prove connectivity. A successful model response does not prove property facts. A listing does not prove ownership, legal title or availability.

## 7. Release and infrastructure boundary

Continue on the isolated Git feature branch and existing draft PR. Do not merge or alter the TRAMPILLERA production service/database as part of this work. Render preview deployment must use a service explicitly dedicated to this branch and publish path; do not repurpose a live WebCodePath/JARVISER service without a separately approved isolation plan.
