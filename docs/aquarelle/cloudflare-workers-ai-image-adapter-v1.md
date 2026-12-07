# AQUARELLE — Cloudflare Workers AI image adapter v1

## Scope

Adds a server-side Text-to-Image adapter for Cloudflare Workers AI using the fixed model
`@cf/black-forest-labs/flux-1-schnell` and the documented REST endpoint:

`POST https://api.cloudflare.com/client/v4/accounts/{ACCOUNT_ID}/ai/run/@cf/black-forest-labs/flux-1-schnell`

The browser never receives the Cloudflare API token. The adapter is isolated from the existing Replicate generation router and does not change its behavior.

## Render environment variables

Configure these on the existing `atelje-gea-jarviser` Render service only after creating the Cloudflare account and token:

- `CLOUDFLARE_ACCOUNT_ID` — Cloudflare account ID (32 hexadecimal characters).
- `CLOUDFLARE_WORKERS_AI_API_TOKEN` — token with Workers AI permissions. Prefer the Cloudflare Workers AI API Token template; a custom token needs Workers AI - Read and Workers AI - Edit.
- `AQUARELLE_GENERATION_ACCESS_TOKEN` — existing AQUARELLE studio access gate.

Never commit these values, put them in browser storage, or paste them into chat.

## Routes

- `GET /api/aquarelle/cloudflare-image/status` — reports whether required credentials are present. This is configuration status only, not a live provider probe or quota guarantee.
- `POST /api/aquarelle/cloudflare-image/generate` — requires the studio bearer token and JSON:
  `{"prompt":"...","approveExternalProcessing":true}`

The adapter enforces the model documented 2,048-character prompt limit, sends 4 diffusion steps (the model supports up to 8), requires explicit per-request external-processing approval, applies a three-request/15-minute per-connection rate limit, a 60-second timeout, response success validation, base64 validation and an 18 MiB encoded output limit. The returned image is JPEG.

Successful responses contain the image as base64 with provenance fields. The response is not persisted by the server; client-side import/local vault integration remains a separate step. No queue, database, background worker, upload, provider discovery, automatic retry, or spend authorization is added.

## Safety and verification boundaries

- Credentials present != account entitlement verified.
- Successful API response != commercial-use rights verified.
- Adapter response status COMPLETED means the provider returned a syntactically valid image payload; image decoding, quality, provenance checksum and rights review remain outstanding.
- `spendAuthorizedByStudio` remains false. Cloudflare account billing/quotas are governed by Cloudflare and must be checked by the account owner before use.
- No Hugging Face endpoints, assets, tokens, models or fallback are used.
- Tests use a mocked fetch implementation and do not contact Cloudflare.
