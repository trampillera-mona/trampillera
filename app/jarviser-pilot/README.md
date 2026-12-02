# JARVISER × AI HORDE Pilot

Isolated Render web service for controlled, public-data-only model trials.

## Runtime contract

- AI Horde is attempted first; OVH anonymous is the fallback.
- Ollama is explicitly reported as NOT_CONNECTED until a private, reachable endpoint is configured and verified.
- Only PUBLIC-classified inputs are accepted. Confidential/private inputs are rejected.
- Task types: INTELLIGENCE, MEDIA_DRAFT, AUTOMATION_PLAN, COMMERCE_SIMULATION.
- All execution is SIMULATION_ONLY. No publication, transactions, messages, purchases, infrastructure changes, or other external side effects.
- Human approval remains mandatory for consequential actions.
- Every task emits a structured Render log event with task ID, provider/model, duration, token usage, retries, worker ID availability, cost status, and verification status.
- Worker ID and actual cost are reported as UNAVAILABLE unless a provider response supports them. They are never invented.
- The current task ledger is bounded in-memory state plus Render logs, not a durable queue or database. It is suitable for a short pilot, not long-running production automation.

## API

- `GET /ready` — readiness.
- `GET /api/pilot/health` — capability and limitation disclosure.
- `POST /api/pilot/tasks` — submit a public-data task; Bearer token required.
- `GET /api/pilot/tasks` — latest in-memory task records; Bearer token required.

Example request:

```json
{
  "title": "Editorial background analysis",
  "task_type": "MEDIA_DRAFT",
  "classification": "PUBLIC",
  "prompt": "Prepare a concise outline from this public brief..."
}
```

The response is not editorial approval. Content remains UNVERIFIED until independently reviewed.
