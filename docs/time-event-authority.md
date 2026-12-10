# TRAMPILLERA TIME & EVENT AUTHORITY

An in-process module inside the existing TRAMPILLERA service. It does not create a separate Render service.

## Responsibilities
- Reuses the existing UTC(UA) NTP time service; it does not alter host OS time.
- Registers known application timers and their configured intervals.
- Maintains application heartbeat records.
- Stores an append-only operational event journal with timestamp, source app, task, actor, status, result/error and evidence JSON.
- Exposes a consolidated status endpoint and admin-only journal access.

## API
- `GET /api/time/v1/authority` — sanitized operational snapshot.
- `GET /api/control/time-authority/events?limit=100` — admin-only event journal.

## Safety
- Additive migration only; existing calendar and audit history are untouched.
- No automatic publishing, external writes or cross-application commands.
- A heartbeat proves that this process reported in; it does not prove every app or worker is healthy.
- Timer registration describes configured intervals; it does not by itself prove a timer executed.
