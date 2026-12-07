# TOCE Broker module for AQUARELLE / LOUIS

This module is mounted at `/toce/` inside the existing `atelje-gea-jarviser` Express service.

## Routes
- `GET /toce/health`
- `GET /toce/api/registry`
- `POST /toce/api/dry-run`

## Safety boundary
- Observe and dry-run only.
- No provider API connections, dispatch, provisioning, payments, or spend.
- Default spend limit: zero.
- Provider directory entries are discovery leads, not verified live capacity.
- Never submit personal, confidential, rights-restricted, or sensitive data to untrusted compute nodes.

The module is logically isolated by its route and directory, but shares the Render web-service container and process with LOUIS. It is not a second Render service/container.
