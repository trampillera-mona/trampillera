# NYONYA Staff Tablet — Audit Report v0.1

**Audit date:** 2026-12-19  
**Audited source:** `app/public/nyonya/restaurant/tablet/index.html`  
**Design references:** `STAFF-TABLET-OPERATING-MODEL-v0.1.md`, `STAFF-TABLET-UX-SPEC-v0.1.md`, `STAFF-OPERATIONS-MODULES-v0.1.md`  
**Application source reviewed:** `app/server.js`  
**Branch:** `feature/nyonya-staff-tablet-operations-v0.1`  
**Status:** SOURCE REVIEW COMPLETE / LIVE BROWSER TEST NOT PERFORMED

## 1. Executive assessment

The current Staff Tablet is a small static preview, not an operational staff workstation. It has a header, a preview warning, six informational tiles and one local-only table-number input. The only JavaScript behaviour echoes the entered table number into the page. It creates no authenticated staff session, table binding, order, ticket, reservation or audit event.

The wider product design is substantially more mature than the current page: the operating model and UX specification describe role-first workspaces, station queues, order lifecycle, floor operations, safety escalation, pass checks, handover and resilience. The implementation gap is therefore primarily an integration and product-delivery gap, not a lack of conceptual design.

**Audit conclusion:** retain the current page as a clearly labelled prototype. Do not present it as ready for a live restaurant shift.

## 2. Scope and method

Reviewed:
- Current tablet HTML, CSS and inline JavaScript.
- Staff Tablet operating model v0.1.
- Staff Tablet UX specification v0.1.
- Staff operations module specification v0.1.
- Relevant authentication/session and routing sections of `app/server.js`.

Not performed:
- No production browser session, HTTP smoke test, device test or accessibility test.
- No database query or migration execution.
- No staff login attempt, POS/KDS test, printer test or real order workflow.
- No changes to existing tablet page, server, database or Render service.

## 3. Current implementation — verified from source

| Area | Current source behaviour | Audit status |
|---|---|---|
| Entry point | Static page at `/nyonya/restaurant/tablet/` | PRESENT |
| Responsive layout | Three-column tiles, two columns under 650px, one under 420px | BASIC |
| Tablet header | NYONYA Staff Tablet and link to Guest Workspace | PRESENT |
| Prototype disclosure | Explicitly says QR/NFC, staff auth, POS and KDS are not connected | GOOD |
| Table entry | Text input accepts a value and echoes it locally | DEMO ONLY |
| Menu availability | Static “Not connected” label | NOT IMPLEMENTED |
| Kitchen tickets | Static “Preview only” label | NOT IMPLEMENTED |
| Reservations | Static “Not connected” label | NOT IMPLEMENTED |
| Guest care | Static “Manual workflow” label; no task creation or assignment | NOT IMPLEMENTED |
| Branch health | Static “No telemetry” label | NOT IMPLEMENTED |
| Staff identity / role / station | No login, profile, role or station selector in this page | NOT IMPLEMENTED |
| Orders / item states | No order list, ticket detail or state transition | NOT IMPLEMENTED |
| Floor plan | No map, table state model or assignment | NOT IMPLEMENTED |
| Alerts / handover | No alert queue, ownership or shift handover | NOT IMPLEMENTED |
| Audit trail | No server event or persistent history | NOT IMPLEMENTED |
| Offline/sync | No queue, retry, conflict or last-confirmed timestamp | NOT IMPLEMENTED |

## 4. Backend and security findings

### Existing platform capability

The reviewed server source contains platform-level employee authentication endpoints and employee-session verification helpers. This is useful infrastructure to assess for reuse, but it is not evidence that Staff Tablet authentication or restaurant authorisation is implemented.

The existing server also has a global cookie-session layer and API same-origin protection. Those controls do not, by themselves, define restaurant branch scope, station permissions or authority to mutate an order.

### Restaurant-specific gaps

No restaurant order, reservation, table, kitchen-ticket, staff-station or shift API routes were found in the reviewed server source. The only Nyonya API mount identified in this audit is the camera gateway; it is not a restaurant POS/KDS or order service.

The current tablet page contains no API calls. No verified restaurant-specific persistence path or event/audit flow is connected to it.

### Required security boundary

Before operational use:
- Authenticate each employee individually; do not rely on a shared crew PIN or device identity.
- Enforce organisation, branch, station, role, resource and state permissions on the server.
- Treat role visibility in the browser as presentation only, never as authorisation.
- Validate all state transitions and prices server-side.
- Record actor, branch, station, action, timestamp, reason and correlation ID for important events.
- Protect sensitive guest/allergen data and expose only the minimum required to the assigned station.
- Define device lock, session expiry, logout and lost-device procedures.
- Require explicit permission and reason for voids, refunds, discounts, overrides and reopening closed checks.

## 5. UX and operational audit

### Critical workflow gaps

1. **No authenticated landing flow.** The page cannot identify who is working, which branch they belong to or what station they are assigned.
2. **No role-first workspace.** HOST, SERVICE, KITCHEN, BAR, PASS/EXPO, RUNNER and SHIFT_MANAGER have no distinct working screens.
3. **No actionable queue.** Staff cannot claim, start, pause, complete, escalate or hand over work.
4. **No shared order truth.** There is no persisted order lifecycle connecting waiter, kitchen, pass and runner.
5. **No safe allergen escalation.** A label mentions dietary notes, but there is no reviewed allergen source, stop-and-check state or authorised resolution.
6. **No floor-state model.** Entering a table number is not the same as seating a guest, assigning a section or binding a validated table session.
7. **No service-call ownership.** Guest requests cannot be created, assigned, timed or resolved.
8. **No exception management.** Late tickets, blocked items, unavailable menu items, failed devices and safety issues are not actionable.
9. **No shift continuity.** There is no opening checklist, station readiness, break handover or closing process.
10. **No resilience model.** No offline state, queued action indicator, retry, conflict resolution or server confirmation is present.

### Usability observations

- The current six-tile layout is an introductory dashboard, not an efficient station interface.
- It does not expose the active staff member, role, station, shift or branch context.
- The table number input is visually presented inside a “Table session” tile and could be mistaken for a real binding despite the disclosure. It should be labelled “Demo only” at field level or replaced with a disabled/illustrative control until a verified flow exists.
- The current CSS has basic responsive breakpoints, but no evidence of touch-target testing, glove use, kitchen viewing distance, high-contrast status states or accessibility validation.
- The interface lacks operational empty/loading/error/offline states and confirmation patterns.

## 6. Risk register

| ID | Severity | Finding | Required control |
|---|---|---|---|
| ST-01 | CRITICAL | No individual staff authentication in tablet | Integrate verified employee identity and secure session |
| ST-02 | CRITICAL | No server-side restaurant RBAC / branch scope | Implement policy checks for every protected action |
| ST-03 | CRITICAL | No persisted order/ticket state machine | Implement transactional restaurant core and validated transitions |
| ST-04 | CRITICAL | Allergen workflow is only descriptive | Reviewed allergen data, stop/escalate/resolve workflow and audit |
| ST-05 | HIGH | No floor/table state or assignment | Branch floor model and explicit host/waiter actions |
| ST-06 | HIGH | No station queues, pass or runner handoff | Station routing, item-level production and handoff |
| ST-07 | HIGH | No event/audit persistence | Append-only operational event trail and actor attribution |
| ST-08 | HIGH | No offline or device-failure handling | Read-only fallback, explicit queue state and safe retry semantics |
| ST-09 | MEDIUM | No shift opening/closing/handover | Checklists and unresolved-work handover |
| ST-10 | MEDIUM | No usability/accessibility/device validation | Tablet test matrix and observed pilot |
| ST-11 | MEDIUM | Branch health is a static label | Real telemetry adapters with verified freshness/status |
| ST-12 | MEDIUM | Table input may imply real binding | Clarify demo state or remove input until backed by a validated session |

## 7. Recommended target workspace

The tablet should open directly into the signed-in worker's assigned mode:

- **HOST:** arrivals, waitlist, reservations, seating and table reset status.
- **SERVICE / WAITER:** assigned section, table sessions, order entry, modifiers, service calls and bill request.
- **KITCHEN:** station queue, item details, priority, timers, allergy warnings, start/ready/block actions.
- **BAR:** beverage queue and stock-out reporting.
- **PASS / EXPO:** cross-station completion, order accuracy, allergy clearance and handoff.
- **RUNNER:** ready items, destination, delivery confirmation and failed handoff.
- **SHIFT_MANAGER:** live exceptions, station coverage, approvals, incidents and handover.

Shared shell: branch identity, staff identity, role/station, shift state (only when timekeeping exists), connection state, last server confirmation, urgent alerts and lock/sign-out.

## 8. Delivery plan and acceptance gates

### Phase 0 — Safe prototype
- Keep the preview warning visible.
- Mark the table field as demo-only or remove it.
- Show role workspace previews without implying that actions are live.
- Add an explicit status legend: DESIGN / DEMO / CONNECTED / VERIFIED.

### Phase 1 — Identity and branch context
- Integrate employee login only after a dedicated security review.
- Resolve active employee, branch assignment, station and permission set server-side.
- Add lock, logout, session-expiry and device assignment handling.
- Acceptance: unauthorised staff cannot access another branch or station data.

### Phase 2 — Restaurant core
- Define restaurant schema and migrations for branches, tables, orders, order items, station tickets, staff assignments and operational events.
- Define API contract and transactional state machines.
- Add server-side RBAC, idempotency, concurrency/version checks and audit events.
- Acceptance: one test order moves through a complete validated lifecycle and survives refresh/relogin.

### Phase 3 — First operational pilot
- Implement one narrow end-to-end flow: HOST seating → WAITER order → KITCHEN station ticket → PASS verification → RUNNER/WAITER fulfilment.
- Add explicit allergen stop/escalation.
- Use synthetic test tickets in a labelled test environment.
- Acceptance: all actions have actor attribution; no status is inferred from a timer; failed/duplicate requests are safe.

### Phase 4 — Shift and resilience
- Add opening/closing, handover, service calls, device health and controlled offline behaviour.
- Test Wi-Fi loss, reconnect, duplicate tap, stale ticket, session expiry, device restart and printer/KDS outage.
- Acceptance: queued actions are never represented as server-confirmed until acknowledged.

### Phase 5 — Integrations
- POS/payment, printers, KDS display hardware, reservations, delivery and inventory are separate adapters.
- Each adapter must pass certification tests before its status is shown as connected.
- Never label an integration LIVE from configuration presence alone.

## 9. McDonald's reference use

The existing reference register is used only for publicly described industry patterns such as order-flow convergence, kitchen production visibility, station coordination and accuracy checks. This audit does not claim access to McDonald's internal systems and does not recommend copying proprietary interfaces or trade dress. NYONYA must validate its own timings, staffing and service model.

## 10. Final status

- **Current page:** STATIC PROTOTYPE.
- **Operating model / UX / module documents:** DESIGN SPECIFICATIONS.
- **Restaurant operational backend:** NOT VERIFIED / NOT IMPLEMENTED in the reviewed source.
- **Live Staff Tablet operations:** NOT LIVE.
- **Production readiness:** NOT READY.

This report is a source-level audit. It is not a live production test, penetration test, legal review or certification.
