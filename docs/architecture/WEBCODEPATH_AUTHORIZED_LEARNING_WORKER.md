# WEBCodePath authorized learning worker

The dedicated background worker is opt-in and must run as a separate Render Background Worker service using the same application image and command `node webcodepath-worker.js`.

Required environment:
- `DATABASE_URL`: same Render PostgreSQL connection used by the web service.
- `DB_SCHEMA`: same isolated schema as the web service.
- `WEBCODEPATH_WORKER_ENABLED=true`: explicit worker opt-in.
- `AI_PROVIDER=qwen` (recommended) and the configured Qwen endpoint/key/model variables already used by the JARVISER provider adapter.
- Optional `WEBCODEPATH_WORKER_POLL_MS` (minimum 2 seconds; default 8 seconds).

The worker only sends user/creator-provided or otherwise explicitly authorized text material to the selected configured provider. It never uses anonymous/public fallback providers. Tasks must belong to an enabled cycle, have approved source rights, an active connector, and a material record with a rights attestation.

Each successful task creates a lesson, practice set and quiz in NEEDS_REVIEW state with provider/model, source URL and content hash provenance. The worker does not publish, update model weights, or promote shared knowledge. Human review is required.

If the worker is not deployed, no tasks are processed. If the environment opt-in is absent, the process exits rather than silently running.
