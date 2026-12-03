# Atelje Gea — isolated JARVISER service

This service exposes only the Atelje Gea profile assistant. It does not start the TRAMPILLERA monolith, connect to the platform database, or mount unrelated platform routes.

## Runtime
- Node.js 22+
- Start: `cd app && node jarviser-architect-service/server.js`
- Health: `GET /ready`
- API: `/api/jarviser-architect/profile`, `/chat`, `/brief`

## Boundaries
- Browser origin allowlist: `https://atelje-gea-showcase.onrender.com`
- Conversation and project memory disabled.
- No database, CRM, file upload, voice, or external handoff.
- The existing JARVISER provider pool is reused; model responses are unverified.
- Profile service descriptions remain draft until studio approval.
- No platform-wide admin/session functionality is exposed.

The service is deployed independently from the static showcase site.
