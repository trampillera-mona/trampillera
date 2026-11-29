# CINDERELLA NEWS INDUSTRIES SYSTEM
## Enterprise News + Professional Intelligence Framework
**TRAMPILLERA framework initiative · Foundation specification · 2026-11-29**

> One connected architecture for public news, editorial workflows, market context and professional intelligence.

## 1. Philosophy and positioning

CINDERELLA NEWS INDUSTRIES SYSTEM is a reusable enterprise design system and interaction framework for modern news and financial-intelligence platforms. It brings together two domains that are often delivered separately:

- **News & Aggregation:** public and professional consumption of news, reporting, analysis and media.
- **Professional Intelligence:** research, entity context, screening, monitoring, market information and decision-support workflows.

The intended experience lets a user move from a report about an election, company or market to related entities, evidence and professional context without losing session continuity or orientation.

CINDERELLA is an independent TRAMPILLERA framework initiative. It is not affiliated with, endorsed by, or a replica of Reuters, BBC, LSEG, World-Check or any other third-party publisher or provider.

## 2. Layer ownership model

### Global Shell
A persistent application shell containing brand, primary navigation, user identity, global search, market ticker, feedback entry point, accessibility controls and focus management.

### News Context
A modular public and professional news experience:
- Homepage and section fronts: World, Business, Markets, Technology, Legal, Sustainability, Sports and other verticals.
- Native article reading experience, search results and live coverage.
- Pictures, video galleries, podcasts, commentary and newsletters.
- Saved stories and configurable news preferences.

### Professional Context
A high-density workspace for task-oriented use:
- Workspace canvas and dual-panel layouts.
- Entity profiles combining available risk context, news and data.
- Screening and match-resolution workflows.
- Data catalogue, watchlists, alerts, analytics and case management.
- API and integration documentation.

### Context switching
Switching between News and Professional changes the main work area and context-specific tools while the Global Shell remains stable. Density, surface treatment and secondary navigation may change, but orientation and session context should be preserved.

### Deep linking
Stories may link to relevant entities and professional workflows. Entity records may link back to related news coverage. The system should preserve history and return paths in both directions.

## 3. Design tokens and visual language

A shared semantic token system covers:
- Content colors: primary, secondary, tertiary and inverse.
- Surfaces: primary, secondary, elevated, inverse and professional dark.
- Brand accent: orange **#f36c00**, with TRAMPILLERA cyan and other contextual accents.
- Semantic states: live, positive, negative, warning and information.
- Typography: sans-serif for interface controls and a readable serif for long-form editorial content.
- Spacing based on an 8-point rhythm, elevation, shadows and a documented z-index scale.
- Motion durations and reduced-motion behavior.

Professional context may use a darker, denser surface while preserving semantic status colors and brand identity.

## 4. Component taxonomy

### Shared primitives
Button, icon button, input, badge, avatar, dual timestamp, ticker item, tooltip, toast, modal, drawer, tabs, accordion and data table.

### News components
Story cards (hero, secondary, standard and compact), section module header, summary bullets, inline newsletter, byline and article tools, author biography, live badge, related stories, media strip, commentary card and market ticker.

### Professional components
Screening result and match card, risk indicator, source evidence panel, case and alert queue item, watchlist item, data catalogue card, KPI tile, dual-panel workspace, command palette and integration status.

### Cross-domain components
Persistent Global Shell, context switcher, shared Save / Follow / Alert / Screen actions and unified feedback.

## 5. Editorial and interaction patterns

- Consistent section-front templates with content-specific modules.
- Sticky navigation without sticky advertising that obscures content.
- Article actions (save, text size and share) close to the byline.
- Absolute and relative publication/update timestamps where reliable data exists.
- Company and instrument references only when entity matching is sufficiently grounded.
- Non-blocking newsletter capture.
- Search with editable query, explicit result count, active filter chips and URL-persisted filter state.
- No intrusive signed-out popups that obscure article headlines.
- Optional subscription or access-control layer, never a prerequisite for basic source attribution.
- Persistent feedback access.
- Keyboard operation, visible focus, semantic landmarks and reduced-motion support.

When an article opens, the feed should remain recoverable; a clear return-to-feed control appears in the reading context. Professional tools appear only in the Professional context.

## 6. Source attribution, verification and rights

CINDERELLA distinguishes source availability from truth, authenticity and legal rights:
- Every aggregated item should identify its publisher/source and publication time when supplied.
- Every story opened from any in-product news surface must first open the native CINDERELLA reading page. This is a universal navigation rule, not a card-specific enhancement. The native page should provide the fullest source-attributed detail available from licensed or supplied material: headline, publisher, author, publication/update time, feed excerpt, canonical permalink and available media metadata. If only a short feed excerpt is available, the page must say so clearly; it must never present the excerpt as the full article or invent missing details. The original publisher link is a deliberate reader choice, not the default story-navigation destination.
- Every native reading page should provide multiple independent discovery paths (for example, news search and general web search) so readers can compare coverage and locate primary documents. Cross-check links are discovery aids, not endorsements or proof.
- RSS/Atom connectivity is not C2PA verification.
- Provenance, C2PA claims, editorial review, AI disclosure and rights/licensing status must be separately represented.
- Third-party article text, photographs, video and audio must not be republished without an appropriate legal basis or licence.
- No claim of verification, certification or source partnership may be simulated.

## 7. News-to-intelligence workflow

1. Discover a story in the News Context.
2. Open it in the native CINDERELLA article template; no news-card or headline click should send the reader directly to the publisher.
3. Review the source-attributed reading dossier, available excerpt, timestamps, canonical link and multiple independent cross-check paths.
4. Identify a relevant person, organization, place or market instrument where supported.
5. Open the corresponding professional context and review available records and evidence.
6. Compare related news coverage and return to the original story without losing orientation.

## 8. Quality and governance

- Accessibility-first implementation targeting WCAG 2.2 AA, subject to formal testing.
- Keyboard support, focus management, reduced motion and accessible live regions.
- Separate performance budgets for News and Professional contexts.
- Semantic versioning for components and a single source of design tokens.
- Documented RFC/change-control process for breaking changes.
- Regular design, security, privacy, performance and rights reviews.
- Explicit status labels: implemented, prototype, planned, unavailable and unverified.

## 9. Roadmap

### Phase 01 — Foundation
Global shell, source-attributed native article view, universal internal story navigation, multi-path cross-check desk, footer identity and this framework overview.

### Phase 02 — Section system
Reusable World, Markets, Technology, Business, Legal and Sustainability templates with vertical, horizontal and progressively deeper content modules.

### Phase 03 — Professional context
Entity profiles, screening patterns, evidence panels, watchlists, alerts and dual-panel workspace.

### Phase 04 — Distributable framework
Versioned design tokens, component catalogue, implementation guide, templates, examples, governance documents and a release bundle.

## 10. Download and release status

This file is the initial human-readable framework specification. It is downloadable and version-controlled. A complete framework distribution package (for example, a ZIP containing source templates, tokens, component examples, documentation and sample integrations) is a separate planned deliverable and is not represented as available in this foundation release.

**Current status:** foundation / work in progress.  
**Maintainer ecosystem:** TRAMPILLERA MEDIA.  
**Principle:** NO SIMULATED SUCCESS. ONLY VERIFIED RESULTS.
