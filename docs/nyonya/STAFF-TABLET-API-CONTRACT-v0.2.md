# NYONYA Staff Tablet API Contract v0.2

**Namespace:** `/api/nyonya/staff`  
**Authentication:** existing employee session or existing platform administrator session  
**Transport:** same-origin HTTPS JSON; API responses are no-store  
**Status:** implemented foundation endpoints; not deployed

## Employee session

The employee first authenticates through the existing platform endpoint:

- `POST /api/auth/employee-login`
- `POST /api/auth/change-password` when `mustChangePassword=true`
- `POST /api/auth/logout`

No shared crew account or PIN is introduced.

## Employee routes

### GET /api/nyonya/staff/context

Requires `requireEmployee`.

Response:
```json
{
  "employee": {
    "id": "17",
    "name": "Employee display name",
    "department": "Service",
    "jobTitle": "Waiter"
  },
  "assignments": [
    {
      "id": "81",
      "roleKey": "WAITER",
      "validFrom": "2026-12-01",
      "validUntil": null,
      "branch": {
        "id": "3",
        "key": "melaka-main",
        "name": "Melaka Main",
        "countryCode": "MY",
        "timezone": "Asia/Kuala_Lumpur",
        "currency": "MYR"
      },
      "station": {
        "id": "9",
        "key": "SERVICE",
        "name": "Service Floor"
      }
    }
  ],
  "selectedAssignmentId": null
}
```

Only the signed-in employee's active, in-date assignments on active branches and stations are returned.

### POST /api/nyonya/staff/station/select

Requires `requireEmployee`.

Request:
```json
{ "assignmentId": "81" }
```

The server verifies employee ownership, assignment dates, branch state, station state and role/station mapping before writing the selected context to the signed session cookie. It writes `STAFF_STATION_SELECTED` to `nyonya_staff_audit`.

### GET /api/nyonya/staff/station/current

Requires `requireEmployee`. Revalidates the session assignment against PostgreSQL. A revoked or expired assignment is cleared and returns HTTP 409.

### POST /api/nyonya/staff/station/clear

Requires `requireEmployee`. Clears the active station context and writes `STAFF_STATION_CLEARED` when a prior selection exists.

## Administrator provisioning routes

These routes use the existing `requireAdmin` platform guard. They are not accessible to employee sessions.

| Method | Path | Purpose |
|---|---|---|
| GET | `/admin/employees?q=...` | Search active employees by name/email (minimum 2 characters; maximum 30 results) |
| GET | `/admin/branches` | List provisioned branches and station counts |
| POST | `/admin/branches` | Create a DRAFT branch |
| POST | `/admin/branches/:branchId/activate` | Activate a configured branch |
| POST | `/admin/branches/:branchId/stations` | Add a branch station |
| POST | `/admin/assignments` | Assign an active employee to a branch station and role |

### Branch creation

```json
{
  "branchKey": "melaka-main",
  "name": "Melaka Main",
  "countryCode": "MY",
  "timezone": "Asia/Kuala_Lumpur",
  "currency": "MYR"
}
```

Branch creation produces a DRAFT branch. The administrator configures its stations before activating it.

### Station creation

```json
{
  "stationKey": "SERVICE",
  "displayName": "Service Floor"
}
```

Supported keys: `HOST`, `SERVICE`, `KITCHEN`, `BAR`, `PASS`, `RUNNER`, `MANAGER`.

### Staff assignment

```json
{
  "employeeId": "17",
  "branchId": "3",
  "stationId": "9",
  "roleKey": "WAITER"
}
```

Role-to-station pairs are enforced by the API:
- HOST → HOST
- WAITER → SERVICE
- KITCHEN → KITCHEN
- BAR → BAR
- EXPO → PASS
- RUNNER → RUNNER
- SHIFT_MANAGER → MANAGER

## Error semantics

- 400 — malformed or unsupported input.
- 401 — employee session invalid or inactive.
- 403 — employee lacks the requested active assignment or endpoint role.
- 404 — requested employee, branch or station does not exist.
- 409 — assignment is no longer valid, or branch/station must be activated first.
- 500 — unexpected server failure; no success is implied.

## Important limitation

This contract does not yet define order, table, kitchen ticket, payment or service-call endpoints. Role permission labels in the current UI are descriptive metadata only. They must not be used as authorization until the order-processing API implements server-side policy checks for every operation.
