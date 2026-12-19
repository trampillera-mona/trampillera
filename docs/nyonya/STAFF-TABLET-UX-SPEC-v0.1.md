# NYONYA STAFF TABLET — UX AND SCREEN SPECIFICATION v0.1

**Status:** DESIGN ONLY / NOT IMPLEMENTED  
**Parent:** STAFF-TABLET-OPERATING-MODEL-v0.1.md  
**Audience:** Product, UX, frontend, backend, restaurant operations and QA.

## 1. UX objective

The interface should reduce the time between noticing work and safely completing the next action. It should not resemble a generic admin dashboard. The active employee should land directly in the station they are working.

## 2. Global shell

### Header (always visible)
- NYONYA wordmark and branch short name.
- Active station and role selector (only assigned roles).
- Staff avatar/initials and lock/sign-out.
- Connectivity state and last successful server sync.
- Alert count; critical alert summary.
- Shift state only when backed by a real shift record.

### Main canvas
- Role-specific workspace.
- One primary action per work card.
- Filters for station, status, due window and service period where permitted.
- Search by order display number/table; guest name search only for roles that need it.

### Utility rail
- Alerts and escalations.
- Service calls.
- Shift handover.
- Help / incident.
- Manager approvals when authorised.

### Interaction language
Use action verbs: ACCEPT, START, PAUSE, MARK READY, SEND TO PASS, CONFIRM HANDOFF, RESOLVE. Avoid vague buttons such as OK, DONE or PROCESS.

## 3. Login and station selection

1. Staff member authenticates with an individual account.
2. Server returns identity and branch-scoped role assignments.
3. If one assigned station exists, open it directly.
4. If multiple assigned stations exist, ask the worker to select the current station.
5. If no branch/station assignment exists, deny operational access and show a manager-contact instruction.
6. Show the signed-in identity, branch and station persistently.
7. Lock after configured inactivity; unlock with re-authentication.

Do not create a shared tablet login that attributes all actions to an anonymous device.

## 4. Role landing screens

### HOST — Arrival & Seating
Priority cards:
- Arrivals due now.
- Walk-in waitlist.
- Tables available / reset required.
- Guests waiting for assistance.

Core actions:
- CHECKED IN
- ADD TO WAITLIST
- ASSIGN TABLE
- MOVE PARTY
- MARK TABLE RESET
- ESCALATE ACCESSIBILITY / SPECIAL REQUEST

Reservation detail: reservation reference, arrival window, party size, guest name/contact as permitted, preferred area, approved notes, status and history. Do not expose payment data.

### SERVICE — My Section
Default view:
- Assigned table tiles with table state and elapsed service time.
- Open order count and outstanding guest calls.
- Ready items waiting at pass.
- Tables needing attention.

Table detail:
- Table number and party count.
- Current course / open checks.
- Order timeline.
- Add item / modifier / note.
- Request course fire, where supported.
- Service calls: water, cutlery, assistance, bill, complaint.
- Request bill / split bill only if POS/payment design supports it.

Order entry:
- Categories and search.
- Dish name preserved in original form, with locale-specific helper text.
- Price and availability from server.
- Quantity, spice, modifiers and dietary information.
- Allergy statement separated from ordinary preference note.
- Review order before submit.
- Server confirmation receipt and order number.

### KITCHEN — Station Queue
Default columns:
- NEW
- ACCEPTED
- IN PROGRESS
- BLOCKED
- READY

Ticket card:
- Large order number.
- Table / pickup destination.
- Item name and quantity.
- Modifiers in high-contrast text.
- Allergy escalation banner where relevant.
- Course and due indicator.
- Ticket age and configured target.
- Other station dependencies, if any.

Actions:
- ACCEPT
- START
- PAUSE WITH REASON (if enabled)
- MARK READY
- REPORT BLOCKER
- REQUEST MANAGER

A kitchen worker can see only the dietary/preparation information necessary for safe fulfilment, not unnecessary guest contact details.

### BAR — Beverage Queue
- Drinks grouped by ticket and due time.
- Hot/cold and size modifiers.
- Allergy/caffeine/ingredient flags only where verified and relevant.
- Start / ready / blocked actions.
- Ready beverages move to pass or runner handoff, not directly to fulfilled.

### PASS / EXPO — Assembly & Accuracy
- Parent order with all station components.
- Missing component indicators.
- Quantity and modifier checklist.
- Table / pickup destination.
- Packaging and cutlery requirements.
- Allergy clearance status.
- Checker identity.

Actions:
- START CHECK
- FLAG MISMATCH
- REQUEST MISSING ITEM
- PASS CHECK
- RELEASE TO RUNNER / HOST

The interface must not allow PASS CHECK while required components or safety escalations remain unresolved.

### RUNNER — Delivery Queue
- Ready orders sorted by release time and destination.
- Table map / pickup shelf identifier.
- Order completeness summary.
- Handoff action.

Actions:
- CLAIM
- CONFIRM DELIVERED
- REPORT WRONG DESTINATION
- RETURN TO PASS

Delivery confirmation records the runner and timestamp. It must not automatically close payment.

### SHIFT_MANAGER — Live Shift
Top-level tiles:
- Active orders by state.
- Overdue / blocked tickets.
- Open guest calls.
- Reservations awaiting action.
- Station load.
- Sold-out items.
- Device / network incidents.
- Pending approvals.

Manager actions:
- Reassign station (permission required).
- Resolve escalation.
- Approve configured override.
- Mark incident owner.
- Review handover.
- View audit trail for a specific operational entity.

No decorative KPI values. Empty or unavailable data must display NO DATA / NOT CONNECTED, not zero or invented percentages.

## 5. Shared order detail and timeline

Every role reads a consistent order timeline. Example event sequence:

1. Order submitted (source + timestamp).
2. Accepted by restaurant.
3. Items routed to stations.
4. Each station acknowledges and starts items.
5. Items become ready.
6. Pass check completed.
7. Runner claims order.
8. Order delivered / collected.
9. Payment status updated by verified payment source.

The UI must distinguish:
- requested by guest,
- submitted to server,
- accepted by restaurant,
- accepted by a production station,
- prepared,
- passed,
- handed over,
- fulfilled,
- paid.

These are not interchangeable.

## 6. Alerts and priority

Priority levels:
- P0 SAFETY — allergy uncertainty, food safety incident, emergency.
- P1 SERVICE BLOCKER — order cannot progress, wrong/missing item, device down affecting service.
- P2 TIME RISK — configured preparation target exceeded or at risk.
- P3 ROUTINE — normal service request, low-stock warning, checklist reminder.

P0 must be visually distinct and require acknowledgement/escalation. It must never be silently dismissed. P2 timing alerts must not imply food is unsafe or late for the guest unless the business rule says so.

## 7. Responsive layouts

### Landscape tablet
- Header across top.
- Primary work queue in two/three columns where content remains readable.
- Utility rail on right.
- Ticket cards use stable widths.

### Portrait tablet / phone fallback
- Single-column queue.
- Critical alert pinned at top.
- Bottom navigation for primary role actions.
- No tiny multi-column ticket grid.

### Kitchen display at distance
- Optional high-visibility mode with large type and limited metadata.
- Do not expose guest contact details.
- Sound alert configurable; visual state remains sufficient without sound.

## 8. Empty, loading, error and offline states

Every data view needs:
- LOADING — data is being fetched.
- NO ACTIVE WORK — confirmed empty result.
- NOT CONNECTED — backend/provider unavailable.
- OFFLINE — cached data with last-sync time.
- QUEUED — action stored locally but not confirmed.
- SYNC CONFLICT — server rejected or state changed elsewhere.
- PERMISSION REQUIRED — signed-in user lacks access.
- ERROR — retry action and trace/reference ID where safe.

Never use a blank panel that could be mistaken for an empty queue when the service is disconnected.

## 9. Prototype-to-live labelling

Until real APIs are implemented:
- Label all local-only actions PREVIEW ONLY.
- Do not display successful order submission, staff authentication, shift clocking, kitchen ticket creation or table binding as live.
- Use a visible TEST DATA label for seeded demonstration tickets.
- Never mix test and production tickets in the same queue.
- Remove prototype warnings only after end-to-end acceptance gates pass.

## 10. UX acceptance checklist

- [ ] Staff can identify current branch, role and station immediately.
- [ ] Every actionable card has one clear primary action.
- [ ] Critical safety alerts cannot be silently dismissed.
- [ ] A ticket shows its current owner and next required action.
- [ ] Station queue distinguishes new, in-progress, blocked and ready.
- [ ] Pass check catches missing items and unresolved safety flags.
- [ ] Guest personal data is minimised by role.
- [ ] Offline and queued states are unmistakable.
- [ ] Portrait and landscape layouts remain usable.
- [ ] Keyboard, touch and scanner behaviour is tested on target hardware.
- [ ] No UI state implies backend success without server confirmation.

## 11. Proposed visual direction

Retain NYONYA's Peranakan heritage rather than copying McDonald's visual identity:
- Deep emerald / charcoal work surfaces.
- Warm ivory primary text.
- Restrained antique gold for identity and non-critical accents.
- Clear amber for due/attention; red reserved for safety/critical states.
- Large readable cards and strong spacing.
- Decorative heritage elements stay outside dense operational ticket areas.
- High-contrast kitchen mode prioritises legibility over cinematic imagery.

Operational screens should be calmer and more functional than the guest-facing restaurant page.
