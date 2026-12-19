# NYONYA STAFF TABLET — OPERATING MODEL v0.1

**Status:** DESIGN / NOT IMPLEMENTED / NOT DEPLOYED  
**Branch:** `feature/nyonya-staff-tablet-operations-v0.1`  
**Scope:** NYONYA restaurant staff workspace only.  
**Product objective:** A role-aware, branch-scoped operating workspace for front-of-house, kitchen, pass/expo, bar, runners and shift management.

> This is an independent design derived from publicly described restaurant-operation patterns. It is not a McDonald's product, implementation, partnership, endorsement, or claim about McDonald's confidential systems. McDonald's is used as a public industry reference for workflow principles only.

## 1. Product definition

Staff Tablet is the operational work surface between guest demand and restaurant fulfilment. It must help a team answer, at any moment:

1. What needs attention now?
2. Who owns the next action?
3. What is blocked, late, unsafe, or waiting?
4. What has actually happened, and what is merely requested?
5. What must be handed to the next station?

The tablet is not just a POS skin. It is a coordinated set of station workspaces backed by a single restaurant order and event model.

### Design principles

- **One order truth:** guest, waiter, kitchen, pass and manager views read the same persisted order state.
- **Role-first:** show the next useful action for the signed-in worker, not a wall of unrelated modules.
- **Station-aware:** route each order item to the station responsible for producing it.
- **Exception-first:** surface allergy escalation, unavailable items, delayed tickets, failed devices and service calls before routine information.
- **Human-confirmed:** never infer that food is cooked, delivered, paid, or a table is occupied merely because a timer elapsed.
- **Low cognitive load:** large touch targets, clear verbs, stable positions, short labels, restrained colour, no hidden critical action behind hover.
- **Traceable operations:** every meaningful state transition records actor, branch, station, time, source and reason where applicable.
- **Graceful degradation:** show last confirmed sync time and clearly separate queued local actions from server-confirmed actions.
- **Hospitality over automation:** automate routing and reminders; keep guest-sensitive decisions with staff.

## 2. Reference principles and NYONYA interpretation

| Publicly described reference pattern | NYONYA application |
|---|---|
| Orders enter through multiple channels and converge into kitchen production workflows. | One order intake pipeline for table service, counter, QR/guest web, takeaway and delivery adapters. Channels remain labelled; no channel gets a separate hidden order truth. |
| Kitchen video / production systems present work to production teams. | Kitchen queue grouped by station, due time, course and ticket age; item-level acknowledgement and completion. |
| Production and assembly are coordinated across stations. | Explicit routing map: hot kitchen, wok, cold/sambal, dessert/kuih, bar, pass. Branches can configure stations. |
| Accuracy tools catch errors before handoff. | A required pass checklist compares ticket items, modifiers, allergy flags, quantities and packaging before READY FOR PICKUP / SERVED. |
| Automated inventory and connected equipment can reduce manual work. | Future inventory counts, low-stock signals and equipment incidents; no sensor or inventory truth is claimed until integrated. |
| Simplified crew workflows and role-specific tools reduce decision load. | Staff landing screen opens directly in assigned role/station mode with only permitted actions. |
| Innovation is tested in realistic restaurant simulations. | NYONYA pilot uses scripted test shifts, synthetic tickets clearly marked TEST, observed timing and crew feedback before live use. |

The reference patterns are described in public McDonald's material; see the Reference Register. NYONYA should adopt the operational lesson, not reproduce proprietary UI, trade dress, source code or undocumented processes.

## 3. Users, roles and access boundaries

A person may hold more than one role, but the active station/role must be explicit. A manager may switch into an operational station only if assigned and authorised; switching is logged.

| Role | Primary workspace | Allowed operational scope | Must not automatically receive |
|---|---|---|---|
| HOST | Arrival & seating | Reservations, waitlist, guest arrival, table assignment, queue notes | Payroll, refunds, full finance, staff credentials |
| SERVICE / WAITER | My section | Assigned tables, order entry, modifiers, service calls, course requests, bill request | Other branches, staff administration, unrestricted refunds |
| KITCHEN | Production queue | Assigned kitchen stations, item preparation state, ticket notes, stock-out alerts | Guest contact details beyond necessary dietary/service context, finance |
| BAR | Beverage queue | Drinks tickets, beverage modifiers, bar stock-out reporting | Kitchen-only controls, finance |
| PASS / EXPO | Order assembly | Cross-station ticket view, accuracy check, handoff/ready state | Staff payroll, role administration |
| RUNNER | Delivery queue | Ready items, table/guest destination, delivery confirmation | Menu pricing administration, finance |
| SHIFT_MANAGER | Live shift | Floor overview, station assignment, escalation, approved overrides, incident log | Organisation-wide ownership controls unless separately granted |
| BRANCH_MANAGER | Branch operations | Branch configuration, staff assignment, menu availability, reports, branch audit | Other branches unless explicitly assigned |
| OWNER | Organisation | All authorised branches, roles, policies, reports and configuration | Secrets or raw credentials |
| AUDITOR | Read-only | Approved operational/audit reports | Mutations and credential access |

### Permission model

- Permissions are server-side capabilities, not UI visibility flags.
- Every assignment is scoped to an organisation and branch; optional station scope narrows it further.
- A role name alone is insufficient: evaluate user, branch assignment, station assignment, action, resource and current state.
- Refunds, voids after submission, reopened closed checks, discounts above configured limits, allergen overrides and role changes require explicit permissions and reason capture.
- High-risk actions may require manager re-authentication or a second approver; exact policy is a later decision.
- No shared crew PIN as the only identity boundary. Individual staff identity is required for accountable actions.
- A device can be assigned to a branch/station, but device identity never substitutes for staff identity.

## 4. Staff workspace information architecture

### Persistent shell

- Restaurant / branch identity and branch timezone.
- Active staff identity, role and station.
- Shift state: NOT CLOCKED IN / ON SHIFT / BREAK / CLOCK-OUT PENDING, only when a real timekeeping workflow exists.
- Connection state: ONLINE / SYNCING / OFFLINE / ACTIONS QUEUED / SYNC ERROR.
- Last server confirmation timestamp.
- Priority alert strip for safety, allergy, overdue ticket and system incidents.
- Role workspace navigation and a clearly visible lock / sign-out control.

### Workspace modules

1. **My Work** — next actions, assigned tickets, assigned tables and outstanding service calls.
2. **Floor** — visual table map, occupancy and table-service state.
3. **Orders** — search and inspect permitted active/recent orders.
4. **Production** — station queues and item-level preparation.
5. **Pass & Handover** — order completeness, staging and runner handoff.
6. **Reservations & Waitlist** — host workflow.
7. **Guest Care** — service requests and safe escalation of dietary/allergen questions.
8. **Availability** — request or perform authorised sold-out / temporarily unavailable changes.
9. **Shift Handover** — unresolved work, incidents, stock-outs, equipment issues.
10. **Checklists** — opening, station readiness, food-safety tasks and closing, once approved checklists are defined.
11. **Help & Incident** — device issue, printer issue, network issue, safety incident.
12. **Manager View** — permitted live branch overview and approvals.

The home screen is role-configured; modules are not all shown to every employee.

## 5. Core order lifecycle

Order lifecycle and payment lifecycle are independent.

**Order:** DRAFT → SUBMITTED → ACCEPTED → IN_PREPARATION → READY_FOR_PASS → READY_FOR_HANDOFF → FULFILLED

Allowed exception states: REJECTED, CANCELLED, NEEDS_ATTENTION. A state change must be validated against the previous state and actor permission.

**Payment:** NOT_REQUIRED / PENDING / AUTHORIZED / PAID / FAILED / PARTIALLY_REFUNDED / REFUNDED. Payment status must come from a verified payment/POS source, not a staff tap or browser redirect.

**Fulfilment channel:** DINE_IN / TAKEAWAY / DELIVERY / COUNTER_PICKUP / OTHER_CONFIGURED.

**Order source:** STAFF_TABLET / GUEST_WEB / QR / COUNTER_POS / DELIVERY_PARTNER / IMPORTED. An adapter is not active until connected and tested.

### Required order fields

- Stable order ID and human-readable display number.
- Organisation, branch, service date and branch timezone.
- Source channel and fulfilment channel.
- Table/session or pickup reference when relevant.
- Created/submitted/accepted timestamps.
- Item list with immutable-at-sale item name and price snapshot.
- Quantity, modifiers, course, station routing and item notes.
- Declared allergens/dietary data and explicit escalation status.
- Server-calculated subtotal, tax, discounts, fees and total.
- Payment state and provider reference when applicable.
- Actor and audit history.
- Version / concurrency token for safe updates.

Client-supplied prices, totals, branch IDs, permissions and state transitions are never trusted.

## 6. Production routing and station model

A branch configures its actual stations. Suggested NYONYA starting map:

- HOT KITCHEN — soups, laksa broth, braises and hot components.
- WOK / SAUTÉ — wok-fired dishes and finishing.
- COLD / SAMBAL — cold garnishes, sambal and cold-side preparation.
- KUIH / DESSERT — Nyonya kuih and desserts.
- BAR — hot/cold beverages.
- PASS / EXPO — final assembly, verification and dispatch.

These are proposed logical stations, not a claim about the current physical kitchen layout. One physical team may own several logical stations during quiet periods; routing remains explicit.

### Routing rules

- Menu item configuration determines one primary production station and optional dependent stations.
- A combo or multi-component dish can create linked work items across stations under one parent order.
- Course timing and fire/hold decisions are explicit; do not automatically fire every course at order submission.
- Modifiers travel with the item to every station that needs them.
- Allergy flags are prominent and cannot be hidden in free-text notes.
- A station cannot mark another station's item complete unless an explicit cross-station permission exists.
- If a station is unavailable, the ticket is held and escalated; it is not silently rerouted.
- The pass sees the parent order and all required components, including missing components.

## 7. Ticket timing and workload

Each ticket/item records:
- submitted_at
- accepted_at
- started_at
- ready_at
- passed_at
- fulfilled_at
- target duration / due_at, if configured
- paused duration and reason, if pause is supported

Use configurable targets by branch, station, menu item and service period. Do not hard-code McDonald's timing targets or assume NYONYA dishes have QSR preparation times.

Visual timing states:
- NORMAL — within configured target.
- DUE SOON — approaching target.
- OVERDUE — target exceeded.
- BLOCKED — waiting for a dependency or explicit intervention.
- PAUSED — authorised pause with reason.

Timers are operational signals, not proof that a dish is ready. Staff must confirm actual state.

## 8. Accuracy, food safety and guest care

### Pass accuracy check

Before an order is released:
- Compare ticket item count and quantities with assembled items.
- Verify modifiers and special instructions.
- Verify course completeness and beverage/dessert components where applicable.
- Check table / pickup identifier.
- Check packaging and required utensils where configured.
- Confirm allergy escalation has been resolved by an authorised person.
- Record checker identity and timestamp.

A checkmark must represent a real human confirmation or a verified machine result; never decorative completion.

### Allergen escalation

- Show declared allergen data from a reviewed menu source.
- Distinguish CONTAINS, MAY_CONTAIN / CROSS_CONTACT_WARNING, and UNKNOWN / NOT_REVIEWED according to the approved data policy.
- Never promise allergen-free food based on a missing database value.
- Unknown or conflicting information triggers STOP & ASK MANAGER / CHEF.
- Preserve the guest's exact request and record who resolved it.
- Do not let a waiter or translation layer infer safety from dish names or dietary labels.

### Guest service calls

Examples: assistance, water, cutlery, bill, dietary question, complaint, accessibility assistance. Each call has an owner, status, created time and resolution record. Sensitive guest details are minimised.

## 9. Floor and table operations

Table state is separate from order state.

Suggested table states: AVAILABLE, RESERVED, SEATED, ORDERING, SERVING, BILL_REQUESTED, RESET_REQUIRED, OUT_OF_SERVICE.

- A table may have multiple linked orders and split checks.
- Table merge/split is an auditable manager/host operation.
- A reservation is not a seated guest until check-in and seating are recorded.
- A table is not AVAILABLE until staff confirm reset/cleaning.
- A table map is a branch-configured layout, not a source of truth by itself.
- QR/NFC can suggest a table/session but must be validated server-side and cannot grant staff privileges.

## 10. Shift execution

### Opening readiness
- Staff identity and station assignment confirmed.
- Device/network state checked.
- Station checklist acknowledged.
- Menu availability and stock-outs reviewed.
- Food-safety / temperature checks completed only through an approved, calibrated process.
- Printer / display / POS checks recorded only when devices are actually integrated.

### During service
- Work queue is prioritised by configured due time and safety/guest priority.
- Staff can claim, release or hand over tasks within permission boundaries.
- Manager receives exceptions, not every routine tap.
- Breaks and reassignment cannot silently orphan active tickets.
- Critical unresolved work is visible at shift handover.

### Closing
- Complete/transfer active orders.
- Reconcile outstanding checks only through verified POS/payment integration.
- Record waste and stock counts only with defined units and authorisation.
- Complete approved cleaning / closing checklists.
- Record unresolved equipment incidents and next-shift handover.
- Lock the staff workspace and sign out.

Timekeeping, payroll and HR scheduling are not included until a separate policy and integration decision is approved.

## 11. Offline and resilience model

Offline mode is not permission to invent server success.

- Read-only cached data may be shown with a visible last-synced timestamp.
- New orders and mutations may be queued only if the product owner explicitly enables that operation and the action is safe to replay.
- Every queued action is labelled QUEUED — NOT CONFIRMED.
- Idempotency keys protect retryable creates.
- Server responses determine final state; conflicts require human resolution.
- Payment, refund, role change, allergen clearance and other high-risk operations are disabled offline.
- On reconnect, show sync progress, accepted actions, rejected actions and conflicts.
- Never display a queued local order as accepted by kitchen.

## 12. Events and audit

Candidate events:
- staff.session.started / ended
- staff.station.assigned / changed
- shift.started / break.started / break.ended / shift.ended
- table.status.changed / table.assigned / table.reset_confirmed
- reservation.checked_in / seated / cancelled / no_show
- order.submitted / accepted / rejected / cancelled / fulfilled
- order_item.routed / started / paused / ready
- kitchen_ticket.created / acknowledged / progressed / blocked
- pass.check.started / passed / failed
- service_call.created / assigned / resolved
- menu_item.unavailable / available
- stock.counted / stockout.reported
- equipment.incident.reported / resolved
- checklist.item.completed
- manager.override.approved / denied

Each event should include event ID, entity ID, branch ID, actor ID, role, station/device ID where relevant, timestamp, prior/new state, reason, correlation ID and redacted metadata. Append-only audit history is required for privileged operations.

## 13. Operational metrics

Measure outcomes rather than rewarding speed at the expense of safety or hospitality.

- Order acceptance latency.
- Item preparation time by station and menu item.
- Ticket age and overdue rate.
- Order accuracy / correction rate.
- Time from READY to handoff.
- Guest service-call response and resolution time.
- Stock-out frequency and duration.
- Waste by approved category and unit.
- Equipment incident duration.
- Checklist completion and exception rate.
- Staff workload distribution by station and service period.

Metrics need definitions, data completeness indicators and context. Do not publish fabricated performance percentages or compare NYONYA directly with McDonald's without comparable methodology.

## 14. Security and privacy

- Individual authentication; no anonymous staff mode for mutations.
- Server-side RBAC with branch and station scope.
- Short-lived sessions and explicit idle/lock behaviour.
- Device lock after inactivity; re-authentication for sensitive actions.
- CSRF/origin protections for cookie-authenticated writes.
- Rate limits and audit on login and privileged actions.
- Guest contact details are shown only when necessary for the current task.
- No payment card data stored in staff UI or restaurant database unless a compliant provider architecture explicitly requires it.
- No CCTV view in the staff tablet foundation.
- Avoid exposing full guest notes on kitchen screens; show only necessary dietary/preparation information.
- Audit exports are permission-controlled and redacted.

**Important implementation caveat:** the platform's existing `cookie-session` mechanism is signed-cookie based, not a server-side session store. Do not describe it as server-side session invalidation/expiry. Restaurant auth design must be reviewed against the actual middleware before implementation.

## 15. Device and interaction requirements

- Responsive tablet-first layout; support landscape as primary and portrait as fallback where practical.
- Touch targets sized for gloved/fast use; no hover-only affordances.
- High contrast and readable type at kitchen viewing distance.
- Avoid relying on colour alone; pair status colour with text/icon.
- Large ticket cards; compact secondary metadata.
- Persistent branch, role, station and connectivity identity.
- Configurable sound/vibration alerts with quiet mode and accessibility controls.
- No critical destructive action as a single accidental tap.
- Confirm dangerous actions and require a reason where configured.
- Keep critical actions reachable without deep navigation.
- Show server-confirmed timestamp on operational queues.
- Support keyboard/scanner input only after device compatibility testing.

## 16. Delivery phases

**Phase 0 — Design and workflow validation**
- Confirm real roles, branch stations, floor plan, menu routing and service model.
- Walk through normal, rush, allergy, sold-out, delayed, cancellation and network-loss scenarios.
- Approve data ownership and permissions.

**Phase 1 — Read-only authenticated staff shell**
- Individual login, branch/station context, role landing screen, connection state.
- Read-only orders/tables seeded from a controlled test dataset.
- No production mutations.

**Phase 2 — Host and waiter workflows**
- Table assignment, reservation check-in, draft order, server-side submit, service calls.
- Concurrency and audit tests.

**Phase 3 — Kitchen and pass**
- Station routing, item ticket state, pass accuracy checklist, handoff.
- Controlled pilot with test tickets, then a supervised live pilot.

**Phase 4 — Shift manager and checklists**
- Exception overview, station assignment, approvals, handover and approved checklists.

**Phase 5 — Integrations**
- POS, payment, printers, delivery, messaging, inventory sensors and equipment telemetry only after provider selection, security review and end-to-end verification.

## 17. Acceptance gates

- A worker sees only assigned branch/station work.
- Negative permission tests prove unauthorised actions fail server-side.
- Two staff cannot accidentally overwrite each other's order changes without a conflict response.
- Every ticket is traceable from source to fulfilment.
- A multi-station dish cannot be released while a required component is missing.
- Allergy uncertainty blocks unsafe confirmation and produces an escalation.
- A local queued action is never represented as server-confirmed.
- A duplicate retry does not create duplicate orders.
- A manager override records actor, reason and previous/new state.
- Staff can identify overdue and blocked work without relying on colour alone.
- Shift handover preserves unresolved work.
- Existing guest/admin/tablet public pages remain unchanged until a separately approved implementation task.
- No non-restaurant platform route is changed by this design package.

## 18. Open decisions — intentionally not guessed

- Actual NYONYA branch count and branch operating hours.
- Whether table service, counter service, takeaway and delivery all launch in the first branch.
- Physical kitchen layout and real station ownership.
- Staff identity provider and onboarding process.
- Whether breaks/time clock are in scope or handled by an external HR system.
- Food-safety checklist owner and jurisdictional requirements.
- Target service times by dish and station.
- POS/payment provider and fiscal requirements for each country.
- Printer, kitchen display and network hardware.
- Offline mutation policy and acceptable queue duration.

Until these are decided, defaults remain configuration proposals, not live behaviour.
