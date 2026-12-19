# NYONYA Staff Tablet — Foundation v0.2

**Status:** IMPLEMENTATION BRANCH / NOT DEPLOYED / NOT PRODUCTION-READY  
**Public path:** `/nyonya/restaurant/tablet/`  
**API namespace:** `/api/nyonya/staff`  
**Migration:** `0029_nyonya_staff_identity_and_stations.sql`

## 1. What this slice implements

This release establishes the first real identity and station-context slice:

1. Employee signs in with the existing individual employee account.
2. Existing password-change requirement is honoured.
3. Server returns only active NYONYA assignments for that employee.
4. Employee chooses one branch + role + station assignment.
5. Server validates the assignment against PostgreSQL before recording it in the signed session cookie.
6. Current station is revalidated against the database when requested.
7. Station selection and clearing are written to the dedicated NYONYA staff audit table.
8. A platform administrator can provision branches, stations and employee assignments through protected setup endpoints.

The browser does not decide or grant permissions. The server returns role permissions only after verifying the employee and active assignment.

## 2. Reuse of existing identity without changing global auth

The existing `/api/auth/employee-login`, `/api/auth/change-password`, `/api/auth/logout` and `requireEmployee` flow are reused.

This change does not modify:
- employee password hashing;
- global cookie-session settings;
- platform-wide employee roles;
- `requireAdmin` or `requireEmployee` semantics;
- other platform modules.

Employee identity remains individual. Shared staff logins are not supported.

The platform currently uses signed cookie-session state rather than a server-side session store. Therefore:
- the selected station is a signed session hint, not the authority;
- every protected station lookup rechecks the assignment in PostgreSQL;
- assignment expiry, suspension or branch/station deactivation prevents further access after revalidation;
- this is not represented as server-side session storage or instantaneous push revocation.

## 3. Schema added

### `nyonya_branches`
Explicit branch registry with branch key, display name, country, IANA timezone, currency and lifecycle status. No branch rows are seeded.

### `nyonya_stations`
Branch-specific workstations: HOST, SERVICE, KITCHEN, BAR, PASS, RUNNER and MANAGER.

### `nyonya_staff_assignments`
Effective-dated relationship between an existing employee, branch, station and NYONYA role. No employee mappings are inferred from legacy department or job-title text.

### `nyonya_staff_audit`
Dedicated record of station selection, station clearing and branch/station/assignment provisioning. No order, payment or guest event is fabricated.

No restaurant branch, staff assignment, role or station is seeded by the migration. A trusted administrator must explicitly configure them.

## 4. Role-to-station mapping

| Role | Required station | Intended workspace |
|---|---|---|
| HOST | HOST | Arrivals, waitlist and floor |
| WAITER | SERVICE | Assigned section and guest service |
| KITCHEN | KITCHEN | Kitchen production |
| BAR | BAR | Beverage production |
| EXPO | PASS | Accuracy and handoff |
| RUNNER | RUNNER | Delivery to table |
| SHIFT_MANAGER | MANAGER | Shift oversight |

One employee may hold multiple explicit assignments. The employee selects the active assignment at sign-in; switching station is an audited action.

## 5. API endpoints

### Employee endpoints — require a valid employee session

- `GET /api/nyonya/staff/context` — employee identity and currently valid assignments.
- `POST /api/nyonya/staff/station/select` — validates and selects an assignment.
- `GET /api/nyonya/staff/station/current` — revalidates the selected assignment.
- `POST /api/nyonya/staff/station/clear` — clears active station context and records the action.

### Provisioning endpoints — existing platform administrator only

- `GET /api/nyonya/staff/admin/branches`
- `POST /api/nyonya/staff/admin/branches`
- `POST /api/nyonya/staff/admin/branches/:branchId/activate`
- `POST /api/nyonya/staff/admin/branches/:branchId/stations`
- `POST /api/nyonya/staff/admin/assignments`

The current bootstrap boundary uses the existing platform administrator guard. Branch-scoped manager administration and delegated approvals are not yet implemented. These endpoints must not be exposed to ordinary employees.

## 6. Browser experience

The tablet page now has:
- individual employee sign-in;
- mandatory first-login password update;
- server-backed assignment list;
- branch / role / station selection;
- current assignment display;
- permission labels returned by the API;
- station switching and sign-out;
- clear messaging when no assignment exists.

It intentionally does not display sample orders, fake kitchen tickets, timers or fabricated branch telemetry.

## 7. Permission boundary

The API currently returns a role-specific permission vocabulary as descriptive context. It is not yet an order-processing authorization system because order routes do not exist in this slice.

Before any order mutation is added:
- route must resolve the employee's active assignment from PostgreSQL;
- route must check branch, station, role and required permission server-side;
- state transitions must be allow-listed and transactional;
- request idempotency and optimistic concurrency must be defined;
- high-risk operations must require reason and authorised approval;
- audit must capture actor, branch, station, entity, action, reason and correlation ID.

Do not treat the permission labels rendered in the browser as security enforcement.

## 8. Explicitly not implemented

- Restaurant order and order-item schema.
- Kitchen tickets and item production lifecycle.
- Table sessions, floor map and reservations.
- Service calls, pass checks and runner delivery confirmations.
- Shift attendance, breaks, handover and timekeeping.
- Allergen catalogue or approved allergen clearance.
- POS, payment, printers, KDS hardware or delivery integrations.
- Offline mutation queue or conflict resolution.
- Branch-manager delegated user administration.
- Automated employee creation or Academy-to-HR onboarding.

The current station console is a connected identity/context shell. It clearly states that order processing is not connected and must not be used for real service.

## 9. Acceptance gates

### Identity
- Invalid credentials are rejected by existing employee authentication.
- Inactive employee is denied.
- Password-change-required employee cannot enter station workspace until password is changed.
- No assignment returns a clear no-assignment state.

### Assignment
- Employee can see only their own active assignments.
- Cross-employee assignment ID is rejected.
- Expired, suspended or inactive branch/station assignment is rejected.
- Wrong role-to-station mapping is rejected at provisioning.
- Station selection and clearing create audit records.

### Security
- All employee endpoints require the employee guard.
- All provisioning endpoints require the platform administrator guard.
- State-changing API requests remain under the existing same-origin guard.
- API responses are no-store.
- No global authentication helper is changed.

### Operational readiness
This foundation is not a restaurant pilot. Do not process guest orders until the order lifecycle, allergen handling, floor model, staff training, monitoring, recovery and end-to-end acceptance tests are implemented and verified.

## 10. Deployment boundary

This is an isolated Git branch. The migration has not been applied to any database. The page and API have not been deployed to Render. No production account, branch or staff assignment has been created. Source review and GitHub file read-back are not substitutes for automated tests, database migration tests or live browser verification.
