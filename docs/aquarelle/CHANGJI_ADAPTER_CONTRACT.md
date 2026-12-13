# LOUIS ↔ ChangJi Adapter Contract

Status: CODED IN TEST BRANCH / NOT MOUNTED / NOT CONNECTED
Branch: test/aquarelle-cinema-stack-2026-12-13
Engine source reviewed: https://github.com/changji-ai/ChangJi
Production deployment: unchanged

## Verified ChangJi API surface

The current upstream HTTP route table exposes:

- `GET /api/health` — engine health.
- `GET /api/doctor` — machine/model readiness report.
- `GET /api/nodes` — local and peer compute nodes.
- `GET /api/projects` — project listing.
- `POST /api/new` — create a project; body requires `path`.
- `GET /api/run/preview?path=...&episode_id=...` — preview work before rendering.
- `POST /api/run` — start/queue a render; requires `project` and `episode_id`; supports `shot_ids` and `skip_draft`.
- `GET /api/run?path=...` — run status.
- `POST /api/job/watch` with `{stream}`, then `GET /api/job/events?stream=...&since=...` — collect progress/result events.
- `POST /api/job/cancel` with `{stream}` — cancel a stream.
- `GET /api/film?path=...` — inspect assembled film.
- `POST /api/film/join` with `{project}` — assemble the final film.
- `GET /api/outputs?path=...` — list generated outputs.

Remote listening requires the ChangJi machine token as a Bearer token. The adapter therefore requires both a base URL and token even for health checks. Remote endpoints must use HTTPS; plain HTTP is allowed only for loopback addresses.

## Adapter implementation

File: `app/jarviser-architect-service/aquarelle-changji-adapter.js`

The adapter is a dependency-injected module. It is not imported by the current production server and adds no route, process, background worker, database write, or network request on module load.

Environment configuration, when a separate worker is actually provisioned:

- `AQUARELLE_CHANGJI_BASE_URL`
- `AQUARELLE_CHANGJI_TOKEN`
- `AQUARELLE_CHANGJI_DISPATCH_ENABLED=true` — must be an explicit operator decision; default is disabled.

Guardrails:
- No configured endpoint/token means no requests.
- Dispatch and project creation remain disabled unless the explicit dispatch flag is enabled.
- Project creation, render start, final-film join and cancellation require explicit approval at call time.
- Render start supports an explicit shot allowlist; it does not silently fall back to whole-film generation.
- No automatic retry is performed for POST requests.
- Requests have a timeout and redirect following is disabled.
- Tokens are sent only in the Authorization header and are not copied into returned error messages.
- No destructive project-delete method is exposed.
- No production credentials, paths or project database are passed by default.

## Test command

From `app/`:

```sh
npm run test:aquarelle-changji-adapter
```

Tests use a fake Fetch implementation and verify the request contract and safety gates. They do not contact ChangJi, create a project, consume GPU time or produce media.

## Still outstanding

1. Run the adapter unit tests in a real Node 22+ environment.
2. Provision/identify an independently hosted GPU worker and verify its GPU, VRAM, disk, FFmpeg, network and persistent workspace.
3. Install a pinned ChangJi release and run `changji --doctor`.
4. Obtain the worker URL and machine token through a secure configuration channel; never commit the token.
5. Verify project paths are on the worker's persistent volume and are not shared with production.
6. Mount the adapter behind a separate AQUARELLE test-only route, still in the test branch.
7. Run the three-shot proof film with explicit human approval and verify MP4/FFprobe/decode/hash/provenance.

Until these steps are complete, the adapter status is NOT CONNECTED and no video generation is claimed.
