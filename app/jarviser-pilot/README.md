# JARVISER × Gemma Model Pilot

Isolated Render web service for controlled, public-data-only model trials.

## Runtime contract

- The pilot requests exactly `koboldcpp/debug-Gemma-4-E2B-it-ARA-Abliterated.i1` from AI Horde.
- Gemma availability is checked against the live worker catalogue for each task. If no worker is online or the response reports a different model, the request fails closed; no alternate model/provider is silently substituted.
- Ollama remains an optional separate local-core route and is reported as NOT_CONNECTED until a private, reachable endpoint is configured and verified.
- Only PUBLIC-classified inputs are accepted. Confidential/private inputs are rejected.
- Task types: INTELLIGENCE, MEDIA_DRAFT, AUTOMATION_PLAN, COMMERCE_SIMULATION.
- Text generation is real provider inference in the isolated pilot; the pilot does not publish content, execute tools, send messages, make purchases, move money, or change infrastructure.
- Every generated response remains UNVERIFIED and requires human review.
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

 
## OLLAMA LOCAL CORE · Modular Edge AI virtual concept

- The JARVISER Pilot Console embeds the Three.js Virtual Station and its removable OLLAMA LOCAL CORE cartridge.
- Cartridge insertion is a virtual UI action; it does not install software or add physical hardware.
- The Ollama connector is disabled until `OLLAMA_BASE_URL` is configured on the isolated Render pilot service.
- `OLLAMA_BASE_URL` must be an HTTPS endpoint reachable from Render. For a computer on a private LAN, use a private, access-controlled HTTPS tunnel or VPN gateway; do not expose Ollama's unauthenticated port to the public internet.
- Optional `OLLAMA_API_KEY` is sent only server-to-server as a Bearer credential and is never sent to the browser.
- Authenticated endpoints: `GET /api/pilot/ollama/status` performs a live `/api/tags` check; `POST /api/pilot/ollama/chat` runs a single PUBLIC-classified, non-streaming generation against an installed model.
- The browser keeps the pilot token in tab memory. It is not passed to the embedded station frame, persisted, or exposed to the Ollama endpoint.
- Model output is always UNVERIFIED and requires human review. No tools, publication, purchases, messages, or infrastructure actions are enabled.
