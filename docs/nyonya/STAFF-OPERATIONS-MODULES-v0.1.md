# NYONYA STAFF OPERATIONS — MODULE DETAIL v0.1

**Status:** DESIGN ONLY / NOT IMPLEMENTED  
**Parent:** STAFF-TABLET-OPERATING-MODEL-v0.1.md

## 1. Kitchen Production Control

### Work model
The parent order creates station work items. A station queue is a live work list, not a passive list of orders. Each item has an owner/claim state, priority, due target, dependencies, modifiers, safety flags and transition history.

### Queue behaviours
- New work enters NEW only after server acceptance.
- Station worker claims or acknowledges work.
- START records actual work commencement.
- PAUSE requires an allowed reason and records duration.
- BLOCKED requires a reason and optional dependency.
- READY requires an explicit staff confirmation.
- Pass receives all required components and can flag a mismatch.
- Rework creates a linked correction record; it does not erase the original history.

### Priority policy
Priority considers guest promise, course coordination, ticket age, station dependencies and safety. Managers can adjust priority only with permission and reason. The system must not encourage unsafe rushing or hide older tickets.

### Production controls
- Configurable station map by branch.
- Item-level routing and multi-component parent orders.
- Course fire/hold.
- Station capacity / temporary pause.
- Sold-out and unavailable-item propagation.
- Recipe and menu version references.
- Rework and remake tracking.
- Clear blocked queue and manager escalation.

## 2. Smart Floor

### Floor map
Branch-configured visual plan with zones, tables, seats, accessibility notes and service sections. It is an operational aid; server table records remain authoritative.

### Separate dimensions
- Table state: AVAILABLE, RESERVED, SEATED, SERVING, BILL_REQUESTED, RESET_REQUIRED, OUT_OF_SERVICE.
- Guest/party state: EXPECTED, ARRIVED, WAITING, SEATED, DEPARTED, NO_SHOW.
- Order state: independent order lifecycle.
- Cleaning/reset state: NOT_STARTED, IN_PROGRESS, CONFIRMED.

Do not collapse these into one coloured table status.

### Actions
- Assign section and waiter.
- Check in reservation.
- Add walk-in to waitlist.
- Seat party and record actual party count.
- Move or merge tables with permission.
- Mark reset required and confirm reset after actual completion.
- Record accessibility request with minimal necessary detail.
- Flag out-of-service table and reason.

### Constraints
- Concurrent seating attempts require conflict handling.
- A table cannot be available while a party is seated or reset is unconfirmed.
- A reservation does not automatically occupy a table.
- QR/NFC session identifiers do not authenticate staff.

## 3. Order Accuracy System

### Verification stages
1. Order review before submission.
2. Station ticket interpretation.
3. Item-level production confirmation.
4. Pass / expo completeness check.
5. Runner destination check.
6. Guest handoff confirmation.

### Checklist dimensions
- Correct item and quantity.
- Correct modifiers and spice level.
- Correct course.
- Required accompaniments.
- Allergy/dietary escalation resolved by authorised person.
- Correct table or pickup code.
- Packaging, utensils and labels where configured.

### Discrepancy workflow
- STOP RELEASE.
- Select mismatch type.
- Link affected item and station.
- Notify responsible station.
- Correct / remake / manager resolution.
- Re-run relevant checks.
- Preserve original and correction events.

No check can be automatically green merely because the expected time passed. Human confirmation or verified device evidence is required.

## 4. Crew Management

### Crew profile
Identity, active employment status, assigned branches, roles, stations, training record and permitted emergency contact handling are separate domains. Do not put unnecessary personal data on the tablet.

### Shift operations
- Roster import or approved schedule source.
- Check-in / break / check-out only if legally and operationally approved.
- Station assignment and reassignment.
- Break coverage and active-ticket handover.
- Absence / late arrival reporting.
- Shift handover and unresolved issue ownership.

### Coaching
- Private manager-to-employee feedback.
- Role competency and training needs.
- Documented coaching goals.
- Employee response / acknowledgement.
- Restricted access and retention rules.

Do not turn service metrics into automatic disciplinary scores. Interpret performance with context and human review.

## 5. Restaurant Intelligence

### Operational overview
- Active tickets by station and age.
- Overdue / blocked work.
- Orders by channel and fulfilment type.
- Table occupancy and waitlist.
- Service calls outstanding.
- Stock-out and equipment incidents.
- Handover items unresolved.

### Performance analysis
- Median and percentile preparation time by station/item.
- Accuracy and rework rate.
- Time from ready to handoff.
- Service-call response.
- Stock-out duration.
- Waste by defined unit/category.
- Training completion and competency coverage.

### Data quality
Every metric has a definition, time window, branch/timezone, denominator, missing-data indicator and source. Small samples are flagged. Do not rank individual employees on raw speed or use customer volume as a direct measure of individual performance.

## 6. Cross-module event model

Modules publish domain events to a shared event/audit layer. Example:
- order accepted → production work items created.
- station item ready → pass dependency updated.
- pass check failed → correction task created.
- pass check passed → runner queue eligible.
- runner handoff confirmed → fulfilment state updated.
- table reset confirmed → table can become available.
- staff station reassigned → active work handover required.
- course version updated → affected learning paths flagged for review.

Events are persisted server-side; UI notifications are derived from confirmed events. Offline local actions remain explicitly queued.

## 7. Operational test suite

- Rush with simultaneous multi-channel orders.
- One dish routed to two stations.
- One station temporarily unavailable.
- Guest changes a modifier after submission.
- Allergen information unknown or conflicting.
- One component ready while another is delayed.
- Wrong item found at pass.
- Runner attempts wrong-table delivery.
- Two hosts attempt to seat the same table.
- Waiter reassigned with active open checks.
- Tablet loses network during a queue update.
- Duplicate submit after reconnect.
- Menu item sold out during active order.
- Shift handover with blocked tickets.
- Employee role revoked while session is open.

Each test must verify expected state, rejected transitions, audit events, user-facing feedback and recovery path.
