# NYAM-NYAM — Asia's Gastronomic Super-App
## Product strategy, product requirements and operating blueprint

**Product owner:** TRAMPILLERA  
**Product:** NYAM-NYAM  
**Category:** Gastronomic discovery, local commerce and restaurant-services marketplace  
**Initial market:** Melaka, Malaysia  
**Regional ambition:** Southeast Asia / ASEAN  
**Public product language:** English-first, multilingual by market  
**Document status:** Product strategy and implementation blueprint  
**Version:** 1.0 · 20 December 2026

> **Positioning:** NYAM-NYAM is a regional gastronomic super-app that connects people with food, places, restaurants, local merchants and dining experiences. It combines discovery, dine-in planning, reservations, ordering, delivery integrations, merchant tools, loyalty and food culture in one coherent platform.

This document defines the intended product. It does not imply that every capability is already implemented, commercially available, integrated with a payment provider, or verified with live merchants. The running prototype must label sample data and simulated workflows clearly. Production capabilities become LIVE only after implementation, integration and end-to-end verification.

---

## 1. Executive vision

NYAM-NYAM is not simply a restaurant directory and not merely a food-delivery clone. It is a **gastronomic discovery and commerce network** designed around the full journey between wanting something to eat and enjoying a trusted food experience.

A user may open the app to:
- discover a dish, cuisine, restaurant, café, market or food experience;
- decide where to eat based on location, budget, dietary needs, time and occasion;
- inspect a merchant's menu, photos, location, service options and verified information;
- request or confirm a table reservation;
- place a pickup or delivery order where the merchant and fulfilment network support it;
- find groceries, fresh food, bakeries and local speciality products;
- discover culinary tours, workshops, tastings and regional food events;
- save favourites, share recommendations and earn clearly explained loyalty rewards.

A merchant may use the same platform to:
- publish a structured profile and menu;
- receive and manage enquiries, reservations and orders;
- configure availability, opening hours, service areas and fulfilment methods;
- publish offers and experiences;
- understand demand and customer feedback;
- use operational tools without being forced to replace its existing POS or customer channels.

The platform creates value by making local food businesses easier to discover and easier to work with, while giving residents and visitors a useful, trusted way to explore local food culture.

### Brand promise

**DISCOVER. ORDER. EXPERIENCE.**

Supporting line: **One platform. Every taste. Endless discoveries.**

The emotional promise is exploration and enjoyment. The operational promise is clarity, trustworthy information and dependable service.

---

## 2. Product principles

1. **Local-first, region-ready.** Build a deep, useful Melaka experience before expanding into additional cities. Every market requires local partners, local content, language, currency, tax, payment and regulatory configuration.
2. **Discovery before transaction.** Browsing must be useful without forcing account creation or payment.
3. **One identity, distinct workspaces.** Consumers, merchants, delivery partners and platform operators have different permissions and experiences.
4. **Real status only.** Never display a booking, order, payment, delivery, merchant verification or integration as successful unless the relevant system confirms it.
5. **UNVERIFIED ≠ FALSE.** Unknown information remains unknown. Do not silently turn missing information into a negative assertion or a fabricated positive claim.
6. **Human approval for consequential actions.** Refunds, disputes, merchant suspension, sensitive edits, payouts and policy exceptions require authorized review.
7. **Merchant autonomy.** Merchants retain ownership of their business identity, menu data and customer relationships subject to applicable privacy and platform terms.
8. **Accessible by default.** Mobile-first responsive layouts, keyboard support, readable contrast, semantic controls, reduced-motion support and clear error recovery.
9. **Progressive complexity.** Start with reliable discovery and merchant onboarding. Add payments, dispatch and automation only when operationally and legally ready.
10. **Evidence-led ranking.** Sponsored placements are labelled. Organic rankings explain relevant factors and do not sell undisclosed priority.
11. **Privacy and data minimization.** Collect only what is needed for the requested service, explain its use and apply retention controls.
12. **Low-friction integration.** Prefer documented APIs and established providers over building commodity payment, mapping, messaging or POS infrastructure from scratch.

---

## 3. Reference models and differentiation

The product borrows proven patterns, not another company's brand, protected design or business identity.

| Reference pattern | Useful lesson for NYAM-NYAM |
|---|---|
| Regional super-apps such as Grab | Unified identity, multiple everyday services, local-market operations and partner ecosystem |
| Restaurant discovery platforms such as OpenRice | Structured restaurant information, dish photography, reviews and discovery |
| Reservation platforms such as Chope | Table availability, booking lifecycle, merchant inventory and dining offers |
| Delivery marketplaces such as Uber Eats and foodpanda | Order lifecycle, merchant acceptance, fulfilment visibility and delivery economics |
| Local commerce marketplaces | Merchant self-service, catalog quality, local fulfilment and customer support |

**NYAM-NYAM differentiation:**
- food-first discovery that searches both places and dishes;
- Southeast Asian culinary context and local food culture;
- a Melaka launch identity with a credible ASEAN expansion framework;
- connected consumer and merchant journeys;
- support for dine-in, pickup, delivery, grocery and experiences without pretending every mode is available everywhere;
- transparent evidence and operational status.

The product should not claim to be “the Uber of Asia” in public branding. That phrase is a useful internal analogy only. NYAM-NYAM must establish its own brand, service quality and market position.

---

## 4. Marketplace participants and workspaces

### 4.1 Consumer workspace

Primary needs:
- discover nearby or destination-based food options;
- compare dishes, menus, prices and service modes;
- save lists and favourites;
- make a booking request or reservation;
- order pickup or delivery when available;
- track confirmed orders and receive service updates;
- manage dietary preferences and accessibility needs voluntarily;
- view receipts, support requests, loyalty balance and privacy settings.

Consumer account creation should be optional for basic discovery. Account creation becomes necessary when a user needs persistent saved data, a reservation, an order, payment or loyalty account.

### 4.2 Merchant workspace

Merchant roles:
- owner / account administrator;
- manager;
- menu editor;
- order operator;
- reservation operator;
- finance / reporting user;
- read-only staff member.

Merchant capabilities:
- business profile and branch management;
- opening hours, temporary closures and special hours;
- menu categories, items, modifiers, allergens, availability and prices;
- photos and content moderation status;
- order acceptance, preparation and handover;
- reservation inventory and booking responses;
- pickup instructions and delivery handoff;
- deals, vouchers and experiences;
- analytics and export;
- staff access and audit history;
- support, dispute and payout status where those services are enabled.

Merchant onboarding must verify the business and the authority of the person representing it. Verification status must be explicit: **SUBMITTED, UNDER REVIEW, VERIFIED, REJECTED, SUSPENDED**. Do not imply legal certification merely because a profile has been reviewed by the platform.

### 4.3 Delivery partner workspace

Only introduce this workspace when a real fulfilment model exists.

Capabilities:
- onboarding and identity checks appropriate to local law;
- service area and availability;
- job offer and acceptance;
- pickup and drop-off instructions;
- navigation handoff;
- pickup confirmation and delivery proof;
- incident reporting and support;
- earnings and payout records where supported.

Location tracking must be purpose-limited, permission-based, visible to the partner and restricted to the active task or clearly explained availability mode.

### 4.4 Platform operations workspace

Roles:
- platform administrator;
- regional operator;
- merchant reviewer;
- customer support;
- trust and safety reviewer;
- finance operator;
- content editor;
- auditor / read-only reviewer.

Use least-privilege access, role-based access control, multi-factor authentication for privileged roles, audit logs and dual approval for high-impact actions.

---

## 5. Consumer product modules

### 5.1 HOME — Personal gastronomic starting point

Content:
- location and destination selector;
- universal search;
- curated seasonal and local collections;
- popular dishes and cuisines;
- nearby merchants;
- relevant offers;
- upcoming food experiences;
- recently viewed and saved items;
- clear service availability.

Personalization must be explainable and controllable. Users should be able to reset or edit preferences.

### 5.2 DISCOVER — Search across food and places

Search entities:
- restaurant and branch;
- dish and menu item;
- cuisine and food tradition;
- café, bakery, bar or market;
- grocery and speciality merchant;
- food tour, event, workshop or tasting.

Filters:
- current location or destination;
- distance and neighbourhood;
- open now, with reliable timezone-aware hours;
- price range and currency;
- cuisine, dish and dietary tags;
- dine-in, reservation, pickup or delivery availability;
- accessibility and family-friendly attributes when confirmed;
- rating and review count;
- verified merchant status.

Search quality:
- typo tolerance and synonyms;
- multilingual aliases and transliteration;
- original dish names preserved alongside translations;
- location-aware relevance;
- empty-state suggestions;
- clear indication when information is missing or stale.

Do not state “open now” unless hours and local time are available and the hours data is sufficiently current. Special hours and temporary closures take precedence over standard hours.

### 5.3 FOOD & MENU — Dish-level discovery

A menu item should support:
- canonical item ID;
- original name and localized display names;
- description and ingredients;
- category;
- price and currency;
- portion / serving information where supplied;
- optional modifiers and variants;
- allergen information supplied or confirmed by the merchant;
- dietary labels with evidence and disclaimers;
- photos with rights and provenance records;
- availability and last-updated timestamp;
- merchant and branch relationship.

Never infer that a dish is halal, vegetarian, vegan, gluten-free, allergy-safe or free of a particular ingredient from its name or photograph. Such claims require merchant confirmation and appropriate qualification.

### 5.4 MAP — Geographic discovery

Map and list must work together. A user must be able to browse without granting precise location permission by entering a neighbourhood or destination.

Map requirements:
- clustering at low zoom;
- list/map synchronization;
- accessible list alternative;
- merchant category and availability filters;
- distance calculation using a documented method;
- route handoff to supported mapping providers;
- no fabricated pins or coordinates;
- clear handling of approximate locations.

Do not expose a private home or personal address in public merchant data. A branch location must be confirmed by the merchant or a reliable source.

### 5.5 DINE-IN & RESERVATIONS

Booking lifecycle:
1. user selects branch, date, time and party size;
2. platform requests availability from the merchant or connected reservation provider;
3. user receives a pending request or confirmed reservation, according to the actual provider response;
4. merchant can accept, decline or propose an alternative if the integration supports it;
5. user receives confirmation and booking reference;
6. cancellation, modification, no-show and completion are recorded.

Reservation statuses:
**DRAFT → REQUESTED → PENDING_MERCHANT → CONFIRMED / DECLINED / EXPIRED → CANCELLED / COMPLETED / NO_SHOW**.

A submitted request is not a confirmed booking. Do not show a confirmed table without an authoritative response.

### 5.6 ORDER — Pickup and delivery

Order lifecycle:
**CART → CHECKOUT → PAYMENT_PENDING (if online payment is enabled) → SUBMITTED → MERCHANT_ACCEPTED → PREPARING → READY_FOR_PICKUP / AWAITING_COURIER → PICKED_UP → DELIVERED → COMPLETED**.

Exception statuses:
**REJECTED, CANCELLED, PAYMENT_FAILED, REFUND_PENDING, REFUNDED, DELIVERY_EXCEPTION, DISPUTED**.

Rules:
- merchant acceptance must be explicit;
- price, tax, fees, discounts and delivery charge are itemized before confirmation;
- stock and availability must be rechecked at checkout;
- idempotency keys prevent duplicate order submission;
- retries must not create duplicate charges or orders;
- cancellations and refunds follow published policies and provider capabilities;
- order updates are timestamped and auditable.

### 5.7 GROCERY & FRESH FOOD

Support only after a local fulfilment partner and inventory process are confirmed. Catalog items require units, pack sizes, substitutions, freshness details where relevant, stock timestamp and fulfilment constraints.

### 5.8 FOOD EXPERIENCES & EVENTS

Listings may include:
- cooking classes;
- culinary walks and guided market visits;
- tastings and chef experiences;
- festivals and food events;
- workshops and local food heritage experiences.

Each listing needs organizer identity, date/time/timezone, location, capacity, booking rules, cancellation terms, price/currency and a clear booking state.

### 5.9 DEALS, VOUCHERS & LOYALTY

Vouchers require:
- issuer and funding responsibility;
- valid period and timezone;
- eligible branches and items;
- minimum spend and exclusions;
- redemption limits;
- stacking rules;
- cancellation/refund treatment;
- unique redemption record.

Loyalty must have transparent earning and redemption rules. Do not issue monetary-equivalent points until liability, accounting and local regulatory implications are understood.

### 5.10 COMMUNITY & FOOD MEDIA

Content types:
- customer reviews;
- dish and venue photos;
- short-form editorial stories;
- local food guides;
- merchant announcements;
- community recommendations.

Trust requirements:
- verified-transaction label only when linked to a completed eligible transaction;
- moderation and reporting;
- anti-spam and conflict-of-interest controls;
- clear sponsored content label;
- copyright and consent controls for photos;
- review appeal process;
- no purchase of undisclosed review scores.

---

## 6. Merchant operations and service quality

### 6.1 Menu operations
- bulk import/export using a documented schema;
- draft and publish workflow;
- price and availability history;
- modifier groups and option constraints;
- image compression and responsive delivery;
- scheduled menu changes;
- branch-specific overrides.

### 6.2 Order operations
- real-time or short-poll order inbox depending on infrastructure;
- sound and visual alert preferences;
- accept/reject with reason;
- preparation time estimate;
- station routing where supported;
- item unavailable and substitution flow;
- pickup handover code or equivalent confirmation;
- order history and support trace.

### 6.3 Reservation operations
- opening hours and bookable time slots;
- table capacity and party-size rules;
- blackout dates and special hours;
- booking response and customer notification;
- no-show and cancellation policies;
- optional waitlist only when merchant staff can operate it.

### 6.4 Kitchen and fulfilment operations
A kitchen display system may be introduced as an optional module:
- order ticket;
- station routing;
- preparation status;
- allergen / special instruction prominence;
- quality checklist;
- handover status.

Do not make a simulated kitchen queue look like a live production order queue. The current prototype's demo controls must remain visibly labelled as local demo or simulation until backed by production services.

### 6.5 Merchant performance analytics
Possible metrics:
- profile views;
- menu views;
- search impressions;
- click-through rate;
- booking requests and confirmed bookings;
- accepted and completed orders;
- cancellation and rejection reasons;
- preparation and handover times;
- item popularity;
- customer feedback.

Analytics must define the measurement window, timezone, attribution and data source. Avoid vanity numbers and decorative KPIs.

---

## 7. AI and intelligent discovery

NYAM-NYAM AI is an assistant, not an authority for unverified operational facts.

Example user prompts:
- “Find authentic Nyonya Laksa in Melaka.”
- “I have MYR 30. What can I eat nearby?”
- “Find a quiet place for a family dinner.”
- “Show local desserts I should try.”
- “Find a restaurant with a confirmed reservation slot.”
- “Explain the difference between two Peranakan dishes.”

AI capabilities:
- natural-language search interpretation;
- cuisine and dish explanation;
- translation and transliteration;
- preference-aware recommendations;
- itinerary suggestions;
- merchant content assistance;
- menu categorization assistance;
- support-agent summarization;
- operations insight summaries.

Safety and trust:
- recommendations must link to source records;
- current prices, availability, opening hours, bookings and delivery coverage require live data;
- AI cannot confirm an order, payment, refund or reservation by itself;
- uncertain food safety and allergy questions must be escalated to the merchant or qualified source;
- user preferences are optional and editable;
- prompt and output logs must follow privacy and retention policy;
- human approval is required for consequential merchant or customer actions.

JARVISER Core may orchestrate AI routes and governance. TOOGLE may provide search/research capabilities. RIMA may support research and analytics. The NYAM-NYAM application remains responsible for transaction state, permissions, audit records and authoritative business rules.

---

## 8. Payments, finance and commercial model

Payment architecture should use a licensed payment service provider available in the relevant market. NYAM-NYAM should not store raw card data.

Potential payment methods depend on provider and jurisdiction:
- cards;
- supported local bank or real-time payment methods;
- supported e-wallets;
- cash at pickup or delivery where merchant policy allows.

Before production payments:
- merchant of record and contractual roles are defined;
- fees, taxes, refunds and chargebacks are documented;
- settlement and payout model is tested;
- webhook signatures are verified;
- idempotency and reconciliation are implemented;
- payment state is separated from order state;
- financial audit trail is retained;
- customer receipts and merchant statements are available.

Revenue streams:
1. disclosed marketplace commission on eligible completed transactions;
2. delivery or fulfilment service margin where NYAM-NYAM actually provides or contracts the service;
3. merchant SaaS subscriptions for optional advanced tools;
4. clearly labelled sponsored placements and advertising;
5. reservation or experience booking fees where contractually agreed;
6. voucher distribution or redemption fees where commercially and legally appropriate;
7. analytics or business services only with lawful data use and aggregation.

No merchant should be charged for a service that has not been delivered. Fee schedules must be visible before acceptance.

---

## 9. Regional expansion and localization

### Phase 1 — Melaka, Malaysia
Establish verified local supply, useful food discovery, merchant profiles, dish catalog, map, editorial content and measurable engagement. Validate merchant onboarding and customer support.

### Phase 2 — Selected Malaysian cities
Potential markets include Kuala Lumpur, Johor Bahru and Penang. Each city requires local merchant acquisition, operational support, localized content and service coverage validation.

### Phase 3 — ASEAN market pilots
Potential markets include Singapore, Thailand, Indonesia, Vietnam, Brunei, the Philippines, Cambodia, Laos, Myanmar and Timor-Leste. Expansion is conditional, not automatic. Select one pilot at a time based on partner access, regulation, payment infrastructure, language, logistics and unit economics.

### Localization requirements
- language and locale;
- currency and decimal formatting;
- local timezone;
- address and postal formats;
- tax and invoice rules;
- payment methods;
- merchant verification;
- consumer protection;
- privacy and data residency where applicable;
- food labelling and advertising rules;
- delivery and worker classification rules;
- customer support language and hours.

A regional platform should use market configuration, not country-specific hardcoding scattered throughout the application.

---

## 10. Technical architecture principles

### 10.1 Initial architecture
Keep the current deployment simple and maintainable. A modular monolith is appropriate for the early product until actual traffic, team size and domain boundaries justify service separation.

Suggested logical modules:
- Identity & Access;
- Merchant & Branch;
- Catalog & Menu;
- Search & Discovery;
- Geo & Map;
- Reservations;
- Orders;
- Payments;
- Fulfilment;
- Promotions & Loyalty;
- Reviews & Moderation;
- Notifications;
- Analytics;
- AI Gateway;
- Admin & Audit.

### 10.2 Data ownership
PostgreSQL is the authoritative transactional store for core business records. Search indexes, caches and analytics stores are derived systems and must be rebuildable from source records.

Core entities:
- User, Role, Permission, Consent;
- Merchant, Branch, MerchantMember, VerificationCase;
- Cuisine, Category, Dish, Menu, MenuItem, Modifier, AllergenDeclaration;
- OpeningHours, SpecialHours, ServiceArea;
- Reservation, TableInventory, ReservationEvent;
- Cart, Order, OrderItem, OrderEvent;
- PaymentIntent, PaymentEvent, Refund, Payout;
- DeliveryTask, DeliveryEvent;
- Promotion, Voucher, Redemption, LoyaltyLedger;
- Review, MediaAsset, ModerationCase;
- SupportTicket, Dispute;
- Notification, AuditEvent;
- Market, Locale, Currency, TaxConfiguration.

Every transactional record should have stable IDs, timestamps, ownership relationships and explicit state transitions. Use soft deletion only where it is appropriate; preserve financial and audit records according to retention requirements.

### 10.3 API design
- version public APIs;
- validate all input server-side;
- use consistent error envelopes;
- paginate collection endpoints;
- enforce authorization at object and action level;
- use idempotency for order/payment creation;
- verify provider webhooks;
- apply rate limits and abuse controls;
- document APIs with OpenAPI;
- avoid exposing internal database identifiers unnecessarily;
- never trust client-supplied price, role, merchant status or payment status.

### 10.4 Reliability and security
- TLS everywhere;
- secure session handling;
- password hashing using a modern password hashing algorithm;
- MFA for privileged roles;
- secrets stored in platform secret configuration, never in Git;
- CSRF protection where cookie-based sessions require it;
- output encoding and input validation;
- dependency updates and vulnerability scanning;
- backups and restore drills;
- structured logs with request IDs;
- monitoring for latency, errors and saturation;
- incident response and rollback procedure;
- data export and deletion workflows consistent with law.

### 10.5 Integrations
Integrations should be adapters with documented contracts and health states:
- maps and geocoding;
- payment service provider;
- email/SMS/push;
- delivery partners;
- POS systems;
- reservation systems;
- analytics and AI providers.

Every integration state must be explicit: **NOT_CONFIGURED, CONFIGURED, CONNECTED, DEGRADED, FAILED, DISABLED**. A configured credential is not proof that the integration works. A successful health check is not proof that a complete transaction works.

---

## 11. Data quality, trust and moderation

Every important field should carry provenance:
- source type;
- source reference;
- verified by;
- verified at;
- last updated;
- confidence or review state where appropriate.

Merchant profile states:
**DRAFT, SUBMITTED, UNDER_REVIEW, VERIFIED, REJECTED, SUSPENDED, ARCHIVED**.

Content states:
**DRAFT, PENDING_REVIEW, PUBLISHED, FLAGGED, REMOVED, APPEALED**.

Review integrity:
- detect duplicate and suspicious patterns;
- disclose incentives;
- prohibit fabricated reviews;
- allow merchant responses;
- preserve moderation rationale;
- support appeal and audit.

Food safety:
- never infer allergen absence;
- preserve merchant declarations and timestamps;
- display cross-contamination disclaimers where supplied;
- route high-risk questions to the merchant;
- maintain a correction path for inaccurate menu information.

---

## 12. Privacy, legal and responsible marketplace operations

Before each market launch, obtain qualified local advice on:
- privacy and personal-data processing;
- consumer protection and e-commerce;
- payment and stored-value rules;
- marketplace and merchant contracts;
- tax, invoicing and platform reporting;
- food safety and labelling;
- advertising and sponsored content;
- delivery worker and transport requirements;
- age-restricted goods and prohibited listings;
- intellectual property and image licensing.

Design requirements:
- clear privacy notice and consent;
- purpose limitation and data minimization;
- retention schedule;
- user access/correction/deletion process where applicable;
- secure handling of location data;
- merchant data access boundaries;
- incident and breach response;
- child safety and age-appropriate experiences;
- accessible terms and cancellation/refund policies.

This product blueprint is not legal advice. Market launch requires jurisdiction-specific review.

---

## 13. UX and design system

Brand direction:
- warm tropical editorial atmosphere;
- realistic food and place photography;
- deep rainforest green, warm cream and restrained gold;
- clear typography and strong hierarchy;
- welcoming, confident and culturally respectful tone;
- no cartoonish treatment of real local food culture unless used intentionally as a separate mascot layer.

Experience requirements:
- mobile-first responsive layouts;
- fast first contentful render;
- image optimization and lazy loading below the fold;
- skeletons only when loading is real;
- useful empty, loading, offline and error states;
- accessible labels and focus states;
- touch targets suitable for mobile;
- no horizontal overflow;
- reduced-motion support;
- light and dark themes;
- language selection persisted with a sensible default;
- local time and currency displayed correctly.

Use real photographs with rights and source tracking. Avoid remote assets that can silently disappear; production images should be managed through controlled, optimized assets or a trusted image CDN.

---

## 14. Operational metrics and success criteria

Do not optimize only for downloads or page views.

### Marketplace health
- active verified merchants;
- merchant profile completeness;
- menu freshness;
- search-to-detail conversion;
- detail-to-contact / booking / order conversion;
- successful booking rate;
- merchant order acceptance rate;
- order completion rate;
- cancellation and refund rate;
- repeat customer rate;
- merchant retention;
- customer support resolution time.

### Service reliability
- API availability;
- p50 / p95 / p99 latency;
- error rate;
- payment webhook processing lag;
- notification delivery rate;
- duplicate transaction rate;
- booking/order state mismatch rate;
- recovery time after incident.

### Data quality
- percentage of profiles with verified location;
- percentage of menus updated within the defined freshness window;
- stale opening-hours rate;
- duplicate merchant rate;
- review moderation backlog;
- percentage of recommendations with traceable evidence.

Targets must be set after collecting a reliable baseline. Do not publish invented growth, revenue, order volume or customer counts.

---

## 15. Delivery roadmap and release gates

### Foundation — current prototype
Scope:
- responsive public interface;
- discovery and sample menu;
- map handoff;
- clear prototype labels;
- demo restaurant operations;
- AI gateway connection indicator;
- language and theme controls;
- product documentation.

Exit gate:
- all visible demo data is labelled;
- no demo control claims a live transaction;
- core routes render on supported mobile and desktop sizes;
- no critical accessibility or security issue is known;
- current build and deployment are traceable.

### MVP — verified local discovery
Scope:
- merchant onboarding and review;
- real merchant/branch records;
- searchable catalog;
- accurate hours and location;
- merchant profile editing;
- user favourites and enquiries;
- moderation and support basics.

Exit gate:
- pilot merchants approve their profiles;
- source and freshness fields are populated;
- search and profile journeys pass end-to-end tests;
- privacy and terms are reviewed.

### V1 — reservations and merchant operations
Scope:
- reservation request/confirmation integration;
- merchant booking inbox;
- merchant menu management;
- operational notifications;
- event and audit trail.

Exit gate:
- reservation state is authoritative;
- cancellation and exception flows are tested;
- merchant staff can operate without administrator intervention for normal tasks.

### V2 — ordering and pickup
Scope:
- cart and checkout;
- merchant acceptance;
- pickup workflow;
- payment-provider integration only after commercial and legal readiness;
- refunds and support.

Exit gate:
- test transactions reconcile;
- idempotency prevents duplicates;
- payment and order states remain consistent;
- support can trace a transaction.

### V3 — delivery network and loyalty
Scope:
- partner fulfilment adapters;
- delivery task state;
- tracking and proof of handover;
- promotions and loyalty ledger.

Exit gate:
- local partner contracts and service coverage exist;
- delivery exception and refund paths are tested;
- loyalty accounting is auditable.

### V4 — regional expansion
Scope:
- market configuration;
- additional locales and currencies;
- regional merchant onboarding;
- localized support and compliance;
- market-level analytics.

Exit gate:
- each new market passes a documented launch checklist;
- no market is activated solely because it appears in a country selector.

---

## 16. Testing and release quality gates

Required test layers:
1. unit tests for business rules and state transitions;
2. API integration tests;
3. database migration and rollback tests;
4. authorization and tenant-isolation tests;
5. payment webhook signature and idempotency tests;
6. reservation/order lifecycle tests;
7. responsive browser tests;
8. accessibility checks;
9. security and dependency checks;
10. smoke tests after deployment.

Critical scenarios:
- anonymous user can discover a merchant;
- stale hours do not become “open now”;
- unavailable dish cannot be checked out;
- reservation request is not shown as confirmed;
- duplicate checkout does not create duplicate order or payment;
- merchant user cannot access another merchant's records;
- unauthorized operator cannot issue refund or suspend merchant;
- payment success webhook is verified before payment state changes;
- failed notification does not erase the transaction;
- offline or failed API state is communicated honestly.

Release statuses:
- **CONCEPT** — documented idea;
- **PROTOTYPE** — demonstrable interface or simulated flow;
- **IMPLEMENTED** — code exists;
- **INTEGRATED** — connected to a real external or internal system;
- **LIVE** — deployed and serving;
- **VERIFIED** — tested with evidence against the stated acceptance criteria;
- **DEGRADED / DISABLED** — unavailable or intentionally inactive.

A Render deployment marked LIVE does not prove every feature is functionally verified.

---

## 17. Initial Melaka operating playbook

1. Recruit a small, diverse pilot group of restaurants and food merchants.
2. Obtain permission to publish profiles, menus and photographs.
3. Verify branch location, contact details and standard/special opening hours.
4. Capture original dish names, descriptions, prices and menu freshness dates.
5. Ask merchants to confirm dietary and allergen declarations; do not infer them.
6. Establish a process for profile correction, temporary closure and menu changes.
7. Publish editorial collections that explain local food culture without inventing heritage claims.
8. Test the discovery journey with residents and visitors.
9. Track search failures and missing categories.
10. Add reservations or orders only with merchants who can reliably confirm and fulfil them.
11. Review support cases and merchant feedback weekly.
12. Expand only when the pilot produces reliable operational evidence.

---

## 18. Governance and ownership

TRAMPILLERA is the ecosystem owner and platform governance layer. NYAM-NYAM owns its gastronomic product domain, user experience, merchant relationships and operational rules.

Proposed responsibility boundaries:
- **TRAMPILLERA:** ownership, governance, shared infrastructure and platform policies;
- **NYAM-NYAM:** gastronomic marketplace, catalog, merchant and customer operations;
- **JARVISER Core:** AI orchestration and governed routing;
- **TOOGLE:** search and research capabilities where integrated;
- **RIMA:** research and analytical support;
- **External providers:** payments, maps, messaging, POS and delivery where contracted.

Shared ecosystem services must not bypass NYAM-NYAM authorization, transaction validation or audit rules.

---

## 19. Explicit non-goals for the first release

The first release should NOT:
- claim full ASEAN coverage;
- pretend to have a live courier network;
- accept real payments before provider and legal setup;
- show fabricated restaurant ratings, reviews, opening hours or stock;
- confirm reservations without an authoritative provider or merchant response;
- claim food safety or allergen guarantees without evidence;
- build a proprietary payment processor;
- replace every merchant POS system;
- create a complex microservice architecture before scale requires it;
- use AI to execute refunds, payouts or merchant suspensions without authorized controls.

---

## 20. Immediate implementation priorities

Priority order for the next engineering cycles:

**P0 — Truth and product foundation**
- preserve clear prototype/demo labelling;
- document current implemented routes and actual backend dependencies;
- add a product status ledger;
- establish error, loading and empty states;
- create a reliable merchant/catalog data model before populating live listings.

**P1 — Verified discovery**
- merchant and branch schema;
- profile verification workflow;
- menu data schema and import;
- search and filter API;
- location quality and freshness;
- admin moderation.

**P2 — Merchant self-service**
- authentication and roles;
- merchant dashboard;
- profile/menu editor;
- audit events;
- support workflows.

**P3 — Reservations**
- availability provider contract;
- reservation state machine;
- merchant confirmation inbox;
- cancellation and notification workflow.

**P4 — Ordering**
- cart and checkout;
- merchant acceptance;
- pickup workflow;
- payment integration and reconciliation.

**P5 — Delivery, loyalty and regional scale**
- delivery partners;
- promotions and loyalty ledger;
- market configuration;
- advanced analytics and AI personalization.

---

## 21. Product acceptance statement

NYAM-NYAM is successful when a person can reliably discover a real local food option, understand what is known and what is not known, choose an appropriate next action, and complete that action with clear confirmation and support.

For a merchant, success means being discoverable, receiving accurate enquiries or orders, controlling business information and understanding the value generated by the platform.

For the region, success means local food culture and independent businesses gain a useful digital channel without sacrificing accuracy, autonomy or trust.

**NYAM-NYAM — DISCOVER. ORDER. EXPERIENCE.**  
**One platform. Every taste. Endless discoveries.**  
**Powered by TRAMPILLERA.**
