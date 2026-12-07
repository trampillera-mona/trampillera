# AQUARELLE STUDIO — Atelje Gea JARVISER Render Integration

## Integration branch

- Branch: `feat/aquarelle-louis-atelje-integration`
- Base: `feat/atelje-gea-jarviser-service`
- Original Atelje branch remains unchanged.
- AQUARELLE foundation UI and product documents are copied from `feat/aquarelle-louis-studio-foundation`.

## Route

The Atelje Gea JARVISER Node/Express service now mounts the AQUARELLE static workspace at:

- `/aquarelle/`
- Static root: `app/public/aquarelle/`

The existing API routes remain in place:

- `/ready`
- `/api/jarviser-architect`
- `/api/jarviser-realtor`

No JARVISER route is replaced by the AQUARELLE route.

## Render service

Target service: `atelje-gea-jarviser`

- Current Render URL: https://atelje-gea-jarviser.onrender.com
- Current Render service ID: `srv-dc8mo22fngtc739h1u60`
- Current source branch before deployment: `feat/atelje-gea-jarviser-service`
- Auto-deploy is disabled.
- Existing service is not changed by creating this Git branch.

## Deployment gate

This integration branch is prepared in Git, but it has **not** been connected to Render and has **not** been deployed. Do not describe the route as live until the service is switched to this branch and the deploy is verified.

Before deployment:
1. Confirm the current service deployment is healthy.
2. Preserve the current source branch and latest successful deployment as rollback points.
3. In Render, change only the `atelje-gea-jarviser` service branch to `feat/aquarelle-louis-atelje-integration`.
4. Keep the existing build command: `cd app && npm install --omit=dev --no-audit --no-fund`.
5. Keep the existing start command: `cd app && node jarviser-architect-service/server.js`.
6. Trigger a manual deploy.
7. Verify `/ready`, `/api/jarviser-architect`, `/api/jarviser-realtor`, and `/aquarelle/`.
8. If any existing JARVISER check fails, roll the service source back to `feat/atelje-gea-jarviser-service` and redeploy.

## Honest capability status

The AQUARELLE page is a foundation preview. Its local browser interactions do not mean external AI generation, LOUIS AI orchestration, cloud storage, server-side media conversion, or production publishing are connected. See `FEATURE_STATUS.md`.
