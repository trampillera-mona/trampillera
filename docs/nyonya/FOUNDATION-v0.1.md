# NYONYA FOUNDATION v0.1
## Architecture and implementation plan

Status: DESIGN / NOT DEPLOYED
Branch: feature/nyonya-foundation-v0.1
Scope: restaurant application only. No changes to NYONYA.NEWS, LUXIMMO, or existing public restaurant pages.

## Non-negotiable rules
- GitHub is the source of truth; Render is the deployment target.
- Preserve the current guest, admin, and tablet HTML pages and all existing media.
- Do not add a restaurant migration to production until schema, backup, restore, and compatibility reviews pass.
- Do not expose administrative operations without server-side authentication and authorization.
- Never describe a local preview, configured connector, or simulated event as a real booking, order, payment, kitchen ticket, camera stream, or integration.
- All write operations must be auditable. Critical create/payment operations must be idempotent.
- No unrelated changes to the shared TRAMPILLERA server.

## Verified baseline from source inspection
- Guest page: multi-window UI, draggable windows, tile layout, URL state, theme/locale controls, local cart, local menu filters, and local reservation preview.
- BroadcastChannel currently synchronizes selected presentation state; it is not a backend event bus.
- Admin page is a static prototype. Its note log is browser-local and not persisted.
- Tablet page accepts a table number locally; it does not create a staff-authenticated table session.
- Existing Node.js server and PostgreSQL infrastructure exist at platform level.
- No restaurant-specific API routes or restaurant tables were found in the inspected server and baseline migration.
- Existing camera gateway is separate from restaurant ordering and kitchen operations.
- Render auto-deploy is disabled; deployment must be explicitly triggered and checked.

## Target logical architecture
1. Guest UI — public menu, guest cart, reservation request, guest order tracking.
2. Admin UI — authenticated management workspace.
3. Tablet UI — authenticated staff/table session and service actions.
4. Restaurant API — validation, authorization, business rules, persistence.
5. PostgreSQL — source of truth for branches, menu, tables, reservations, orders, staff roles, audit.
6. Event delivery — SSE/WebSocket only after persistent event model and authorization are in place.
7. Provider adapters — payment, POS/KDS, delivery, messaging; isolated behind interfaces and disabled until configured and verified.

## Security boundary
- Public routes may read published branch/menu data and submit bounded guest requests.
- All administrative reads/writes require an authenticated session and server-side role checks.
- Staff access is branch-scoped. A staff member cannot act on another branch unless explicitly granted.
- Owner/manager actions, refunds, role changes, and sensitive exports require elevated permission and audit events.
- Session cookies: HttpOnly, Secure in production, SameSite=Lax (or stricter where compatible), rotation on login, server-side expiry and logout invalidation.
- CSRF protection for cookie-authenticated state-changing requests; strict origin checks; rate limits on login and public forms.
- Secrets remain in Render environment variables; never commit credentials.
- Camera access remains isolated and is not part of this foundation API.

## Initial roles
- OWNER: organization-wide administration.
- MANAGER: assigned branch operations and reporting.
- HOST: reservations, waitlist, table assignment, guest check-in.
- KITCHEN: kitchen tickets and item preparation state.
- SERVICE: table sessions and service requests.
- AUDITOR: read-only permitted audit and reports.

Authorization must be implemented server-side. Hiding buttons is not authorization.

## Initial domain model
Organization → Branch → (Tables, Menu, Staff assignments)
Guest → Reservation
Guest/Table session → Order → Order items → Kitchen ticket
Dish → Recipe/ingredients → Allergen declarations
All state-changing operations → Audit event

Proposed entities:
- restaurant_organizations
- restaurant_branches
- restaurant_users
- restaurant_roles
- restaurant_user_branch_roles
- restaurant_tables
- restaurant_menu_categories
- restaurant_dishes
- restaurant_dish_translations
- restaurant_ingredients
- restaurant_dish_ingredients
- restaurant_dish_allergens
- restaurant_reservations
- restaurant_orders
- restaurant_order_items
- restaurant_kitchen_tickets
- restaurant_kitchen_ticket_events
- restaurant_audit_events
- restaurant_idempotency_keys

Allergen and dietary data must be curated and reviewed. Do not infer allergen safety from translations or broad labels such as halal-friendly.

## State machines
Reservation:
REQUESTED → HELD → CONFIRMED → CHECKED_IN → COMPLETED
Alternative terminal states: CANCELLED, EXPIRED, NO_SHOW.
A hold must have an explicit expiry. A request is not a confirmed booking.

Order:
DRAFT → SUBMITTED → ACCEPTED → IN_PREPARATION → READY → FULFILLED
Alternative states: REJECTED, CANCELLED.
Payment state is separate: NOT_REQUIRED, PENDING, AUTHORIZED, PAID, FAILED, REFUNDED, PARTIALLY_REFUNDED.
Do not mark an order PAID based only on a browser redirect.

Kitchen ticket:
RECEIVED → REMPAH_PREP → COOKING → READY
Dispatch state is separate: NOT_DISPATCHED, PICKUP_READY, OUT_FOR_DELIVERY, DELIVERED.

## API principles
- Prefix: /api/nyonya/v1
- JSON request/response envelopes with stable machine-readable error codes.
- Validate every request server-side; never trust client prices, branch IDs, role claims, or status transitions.
- Use database transactions for order/reservation state changes.
- Use Idempotency-Key on create-order, reservation confirmation, and provider webhook processing.
- Paginate list endpoints; bound all user-supplied strings and query parameters.
- Public endpoints reveal only published menu/branch data and non-sensitive availability.
- Admin endpoints enforce session + role + branch scope.
- Webhook endpoints verify provider signatures before processing.
- Record actor, branch, entity, event type, timestamp, and redacted details in audit events.

## First implementation sequence
1. Review current server middleware, session configuration, migration runner, and backup/restore procedure.
2. Confirm current SQL migration directory and naming/immutability rules.
3. Implement authentication/authorization helpers in isolation and test against existing platform behavior.
4. Add restaurant schema as a new additive migration only after review.
5. Add read-only branch/menu endpoints.
6. Connect guest menu reads; preserve fallback behavior during rollout.
7. Add reservation workflow with concurrency-safe table holds.
8. Add order workflow and idempotency.
9. Connect admin and tablet with branch-scoped permissions.
10. Add kitchen ticket event delivery.
11. Only then evaluate payments, POS/KDS, delivery, and messaging providers.

## Acceptance gates
- Existing non-restaurant routes pass regression checks.
- Existing restaurant pages and original courtyard image remain unchanged until a separately approved UI task.
- Unauthorized users cannot access admin APIs.
- Each role passes positive and negative authorization tests.
- Concurrent reservation attempts cannot hold the same table/time slot.
- Replayed idempotency keys do not create duplicate reservations/orders.
- Order totals are calculated server-side from published menu pricing.
- Every privileged mutation creates an audit event.
- Backup restoration is tested before production schema changes.
- Render deployment is inspected and health-checked; only verified behavior is labelled LIVE/VERIFIED.

## Explicitly out of scope for v0.1
No payment provider, POS, KDS, GrabFood/foodpanda, WhatsApp, SMS, Wallet passes, CCTV streams, loyalty points, fiscalization, or live multi-branch operation is being connected in this design-only foundation package.
