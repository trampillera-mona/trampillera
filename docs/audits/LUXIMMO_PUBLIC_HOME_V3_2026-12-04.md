# LUXIMMO Public Home v3 — 2026-12-04

## Scope
Public-facing LUXIMMO experience only. The release adds a customer-oriented homepage and a standalone discovery page while preserving existing professional workspaces and the JARVISER Realtor panel. No Control Plane, server routes, database schema, environment variables, other Render services or unrelated products are changed.

## Delivered
- Replaced the former capability/workspace-oriented landing page with a public property portal homepage.
- Added clear customer journeys: buy, rent, sell/let, invest and develop.
- Added destination/market exploration and a professional partner entry point.
- Added a responsive search form that opens a separate discovery page and carries the user's criteria in the URL.
- Added standalone discovery filters with URL-prefill, local criteria state, reset and honest no-inventory state.
- Restored day/night theme using the existing shared LUXIMMO preference helper.
- Kept navigation in independent tabs and preserved JARVISER Realtor on the public and discovery pages.
- Added accessibility labels, responsive layouts, metadata and a focused frontend test.

## Explicit limitations
- No live listing inventory, property cards or actual property availability are connected.
- No customer account, enquiry submission API, agency registration or shared CRM is implemented in this release.
- Search criteria are held in the browser URL/page only; they are not transmitted to an agent.
- Market tiles are navigation categories, not claims of current market coverage or available inventory.
- Images are editorial/illustrative page imagery, not photos of listed properties.
- No legal ownership, title, seller identity, valuation, rental, investment or compliance verification is claimed.

## Next release gate
Connect a source-governed property inventory and listing API; define listing source, publisher, rights, timestamps, status and verification evidence; build property detail routes from real records; then connect consent-based enquiries to tenant-scoped CRM with authentication, role checks, audit history and privacy controls. Complete staging and end-to-end tests before production data is enabled.
