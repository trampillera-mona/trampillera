# TRAMPILLERA Federated App Audit Protocol v1

Status: architecture standard / implementation in progress  
Owner: JARVISER CORE — Ministry coordination  
Principle: autonomous application journals, ministerial reconciliation.

## 1. Ownership model

Each application owns and retains its own operational journal. The journal is not replaced by a mandatory central event database. Each app remains responsible for recording its own events and making an audit export or read-only report available.

JARVISER Ministry performs cross-application reconciliation. It does not silently edit source journals. Corrections are appended as new events by the application that owns the record.

## 2. Minimum journal fields

Each application journal should expose:

- event_id and application_id
- event_time_utc and recorded_at_utc
- calendar_task_id / timer_run_id where applicable
- actor_id and actor_type (human, agent, service)
- action and entity reference
- previous_state and resulting_state
- outcome: SUCCEEDED, PARTIAL, FAILED, SKIPPED, or BLOCKED
- error_code and concise error detail when applicable
- evidence references (logs, source URLs, artifact hashes, deploy IDs)
- approval reference for gated actions
- correlation_id for cross-application handoffs

Sensitive values, credentials, private user content, and unnecessary personal data must never be copied into audit exports.

## 3. Calendar and timer reconciliation

Applications retain their existing calendars and timers. Each app reports scheduled time, actual start, actual finish, deadline, timezone, and timer result. Store canonical timestamps in UTC and retain the originating timezone for display. A timer firing is not proof that the task succeeded.

## 4. Ministry review

JARVISER Ministry compares each application's own journal and scheduler records. It reports:

- missed or delayed tasks
- tasks with no completion evidence
- duplicate or conflicting executions
- stale data and feed freshness
- errors, retries, and repeated failures
- handoffs with no receiving acknowledgement
- approvals missing from gated actions
- clock drift or timezone inconsistencies

The Minister records its own requests, comparisons, findings, and conclusions in the Ministry's own journal. The Ministry may request explanations and remediation; it must not rewrite another application's journal.

## 5. Accountability and due process

Responsibility is assigned from explicit task ownership and recorded actions, not inferred from a job title or an isolated failure. A finding must include evidence, scope, time window, affected task, responsible role or actor, and confidence. Disputed findings remain marked disputed until reviewed. Human approval is required for disciplinary or other consequential decisions.

## 6. Newsroom refresh policy

The Shared Newsroom collector already starts on service startup and attempts a refresh every 30 minutes while the Render web process is awake. The service runs on Render Free and may sleep when idle, so an in-process timer alone does not guarantee a 24/7 schedule.

The companion GitHub Actions workflow runs at minute 0 and 30 UTC and calls the public health endpoint to wake the service. Startup then launches the existing collector. This is a best-effort wake-up mechanism: GitHub scheduled workflows may be delayed, and Render cold starts may take time. The workflow log and Render collector log are the evidence of each attempt. Do not describe this as guaranteed continuous uptime.

## 7. Publication and source rights

Automatic collection is intake only. New sources start with publication disabled and rights status PENDING_REVIEW. Every item remains UNVERIFIED / DRAFT until editorial verification, source-rights review, and a separate publication decision. RSS access does not grant republication rights.

## 8. Initial rollout scope

This rollout adds the Defense News Global RSS source to Shared Newsroom monitoring and schedules periodic service wake-ups. It does not claim that every TRAMPILLERA application has already implemented this journal contract. Each application must be integrated and tested individually before it is marked compliant.
