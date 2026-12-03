# JARVISER ARCHITECT — Atelje Gea text prototype

This module is an isolated profile-aware text assistant mounted at `/api/jarviser-architect`.

## UI
- `/jarviser-architect/`

## API
- `GET /api/jarviser-architect/profile` — public profile summary and capability disclosure.
- `POST /api/jarviser-architect/chat` — profile-scoped text conversation; accepts `message`, optional `locale`, and bounded `messages`.
- `POST /api/jarviser-architect/brief` — validates and formats a preliminary project brief. It does not submit or persist it.

## Runtime behavior
- Uses the existing TRAMPILLERA AI provider pool and JARVISER request router.
- Uses the Atelje Gea runtime profile at `profiles/atelje-gea.json`.
- Conversation storage and project memory are disabled.
- Voice, uploads, CRM handover, and external side effects are disabled.
- Chat is rate-limited. Requests are same-origin; no cross-origin access is enabled.
- Model output is marked unverified and must be reviewed by a human.
- Profile services remain draft until approved by the studio.
- If all model providers fail, the API returns an explicit error and does not fabricate a reply.

## Test
Run from `app/`:
`node --check jarviser-architect/assistant-core.js`
`node --check jarviser-architect/router.js`
`node --test ../scripts/jarviser-architect.test.mjs`

This prototype is not deployed by this branch and does not alter the live Atelje Gea showcase.
