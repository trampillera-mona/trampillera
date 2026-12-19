# NYONYA Peranakan Restaurant Workspace

## Scope
A separately addressable restaurant interface under /nyonya/restaurant/. It does not replace the NYONYA.NEWS editorial portal or alter LUXIMMO. Staff preview: /nyonya/restaurant/tablet/.

## Current prototype capabilities
- Day/night theme toggle; preference stored locally and synchronized across same-origin tabs with BroadcastChannel.
- Five UI locales: English, Bahasa Melayu, Simplified Chinese, Indonesian and Russian. Dish names remain in their culinary source form. Current dictionaries cover core navigation labels; full editorial translation remains a content task.
- Persistent guest workspace shell with independent movable windows for cart, reservation enquiry, fulfilment status and kitchen/branch status. Open-window state is reflected in URL query state.
- Interactive menu categories and client-side allergen-tag filtering; illustrative MYR menu items; quantity/cart and split-bill arithmetic.
- Reservation enquiry preview, room selection and date/time preferences. It does not create a hold or booking.
- Static sample queue progression and operator status. No SSE/WebSocket stream, POS or KDS integration is active.
- Touch-first staff tablet preview at /nyonya/restaurant/tablet/.

## Safety and truthfulness boundaries
- No payment provider, deposits, fiscalisation or wallet pass is connected.
- No reservation database, slot lock, customer account, loyalty ledger or CRM is connected.
- No live order, kitchen, branch, delivery aggregator or staff identity data is connected.
- Ingredient and allergen tags are draft examples only. No halal certification or dietary safety claim is made. Branch operators must validate supplier and cross-contact data before publication.
- Prices and menu content are sample interface data and require operator approval.

## Target architecture (future, not represented as live)
- Typed CMS blocks: heritage/story, menu, tasting sets, branch/hours/wait, events/catering/vouchers, trust/compliance.
- Zod-validated block and menu schemas; branch and seasonal overrides.
- Locale routing: /en/, /ms/, /zh-Hans/, /id/, /ru/; ICU message formatting and reviewed translation glossary.
- API: Node.js/TypeScript or Go; PostgreSQL for menu, reservations, orders and ledger; Redis/Valkey for carts, rate limits and atomic slot holds; object storage for AVIF/WebP media.
- SSE or WebSockets for kitchen events, backed by an idempotent transactional outbox.
- POS/KDS and delivery integrations via signed webhooks and idempotency keys.
- Tokenized payment integration only after a selected licensed provider, merchant account, webhook verification and fiscal requirements are established.
- RBAC for hosts, kitchen, managers and administrators; audit trail for sold-out toggles and menu changes.
- Schema.org Restaurant/Menu/MenuSection/MenuItem, canonical/hreflang, WCAG 2.2 AA, CSP, TLS, OWASP controls, GDPR/PDPA consent and OpenTelemetry.

## Release status
PROTOTYPE — interface interactions are local to the browser. External transactions and operational integrations are NOT CONNECTED. UNVERIFIED ≠ FALSE. NO SIMULATED SUCCESS.
