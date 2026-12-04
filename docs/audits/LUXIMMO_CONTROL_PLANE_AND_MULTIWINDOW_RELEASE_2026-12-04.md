# LUXIMMO Multi-Window Workspaces and Control Plane Reuse — 2026-12-04

## Scope

This increment is limited to LUXIMMO frontend assets and their CI checks. The existing TRAMPILLERA Control Plane, server routes, database schema, Render environment and unrelated products are not modified.

## Control Plane review

Reviewed:
- `app/public/control/index.html`
- `docs/CONTROL-PLANE-WORKSPACE-V2.md`
- Existing authenticated API patterns and registry/diagnostics references in `app/server.js`

Useful principles adopted:
1. **Evidence-aware status semantics** — configured, registered, locally working, integrated and independently verified are distinct states.
2. **Lifecycle discipline** — CRM and property records should have explicit stages and human-owned transitions.
3. **Activity traceability** — future server-side CRM must record actor, timestamp, action, record scope and result.
4. **Tenant and role boundaries** — agency data must not be shared across organisations by default.
5. **Operational diagnostics** — API connectivity, database availability, provider dispatch and external inventory are separate checks.
6. **Recovery discipline** — source-code recovery, database backup and Render rollback are separate mechanisms.

The Control Plane itself was not changed. Its current domain workspace explicitly labels many business engines as planned and does not imply they are implemented. The LUXIMMO work therefore adopts the governance patterns without copying the Control Plane's UI or claiming that its registry is a property CRM.

## Delivered in this increment

- Restored a global day/night control on the LUXIMMO landing page. The selected theme is stored in the existing versioned local workspace preference and synchronises between same-origin tabs.
- Added a standalone workspace shell at `/luximmo/workspace.html`.
- Navigation, hero actions, market cards, workspace entries and footer links open dedicated workspaces in a new tab rather than scrolling the landing page.
- Search form opens the independent discovery workspace with the selected search context.
- Added standalone views for discovery, agency CRM, property portfolio, investment scenarios, development, property operations, spatial studio, decision tools, trust/methodology, partner enquiries and JARVISER Realtor.
- Embedded the existing JARVISER Realtor panel into the workspace shell.
- Added a browser-local agency lead pipeline with NEW, CONTACTED, QUALIFIED, VIEWING, OFFER, WON and LOST states and CSV export.
- Property records reuse the same browser-local property desk store.
- Investment yield calculation uses explicit user-supplied assumptions.

## Important implementation boundary

This is a **multi-window frontend foundation with device-local workflow data**, not yet a shared, multi-tenant SaaS CRM.

Not delivered or claimed:
- Client or agency registration, verified identity or password recovery.
- Server-side property inventory, CRM persistence or cross-device synchronisation.
- Agency tenancy enforcement, production RBAC or team invitations.
- Public listing publication, moderation or legal/ownership verification.
- Live map/geocoding provider, external market data, portals, telephony or messaging.
- Automated notifications, lead scoring or autonomous client contact.
- Verified AI inference on every JARVISER request.

The local CRM is for workflow prototyping only. Do not enter sensitive personal information or confidential documents. It must not be used as the source of truth for client operations.

## Next backend release gate

Before shared client/agency accounts and a production CRM are introduced:
1. Design tenant, user, membership, role, permission and invitation tables.
2. Add explicit server-side authentication, session lifecycle and tenant-scoped authorization.
3. Design property, client, lead, activity and consent records with immutable provenance metadata.
4. Add audit events for create, update, assignment, status transition, export and deletion.
5. Add API-level authorization and cross-tenant isolation tests.
6. Establish a verified PostgreSQL backup and restore checkpoint before applying production migrations.
7. Deploy to a staging schema/environment and perform end-to-end tests before production activation.

**Release statement:** separate workspaces, restored themes and local CRM workflow are implemented in code. Shared accounts and production CRM remain a separately gated backend phase.
