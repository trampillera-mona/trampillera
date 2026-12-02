# TRAMPILLERA Webmaster API Workspace

## Purpose

The Webmaster API Workspace is a dedicated application-integration catalogue for media generation and speech services. It is separate from the JARVISER text-model provider pool and must not share its request protocol or task lifecycle.

Public route: `/control/webmaster/`
Source page: `app/public/control/webmaster/index.html`
Navigation: Control Plane → Data & Intelligence → Webmaster API Catalog

## Capability domains

| Domain | Job contract | Typical lifecycle |
|---|---|---|
| Image | text-to-image, image-to-image, edit, variation | request → image asset(s) |
| Video | text/image-to-video, extend, edit | submit → queued/running → poll/webhook → video asset |
| Music | text-to-music, instrumental, continuation, stems | submit → queued/running → poll/webhook → audio asset |
| TTS | text/SSML-to-speech, voice listing, streaming synthesis | request/stream → audio asset |
| STT | file/stream transcription, timestamps, diarization | upload/stream → processing → transcript |

These are different contracts. A video or music generation request is usually asynchronous; a speech stream may be realtime; image generation may be synchronous or job-based. Adapters must preserve provider-specific capabilities rather than flattening everything into chat completions.

## Provider record

Each catalogue entry should eventually be represented by a server-side record with:

- `id`, `name`, `capability`, `provider`, `accessMode`
- `protocol`, `baseUrl`, `adapterId`, `modelIds`
- `secretRef` (environment variable or secrets-manager reference; never the secret value)
- `documentationUrl`, `pricingUrl`, `termsUrl`
- `limits`, `region`, `retentionPolicy`, `dataUsePolicy`
- `status`: DISCOVERED, REVIEW_REQUIRED, CONFIGURED, VERIFIED, DEGRADED, DISABLED
- `lastVerifiedAt`, `lastErrorCode`, `verificationEvidence`

A provider is not VERIFIED merely because a key exists or an endpoint returns HTTP 200. Verification requires a capability-specific request, a valid parsed output, and an audit record.

## Adapter contract

Each capability adapter must expose:

- `validateInput(input)`
- `submit(input, context)`
- `getStatus(jobId, context)` for asynchronous jobs
- `cancel(jobId, context)` when supported
- `normalizeOutput(providerResponse)`
- `normalizeUsage(providerResponse)`
- `healthCheck(context)`

Adapters declare supported operations and whether they are synchronous, asynchronous, streaming, or webhook-driven. They must return explicit unsupported-operation errors rather than silently changing the requested operation.

## Routing

JARVISER may classify a task and delegate it to this workspace:

- image task → Image adapter registry
- video task → Video adapter registry
- music task → Music adapter registry
- speech synthesis → TTS adapter registry
- transcription → STT adapter registry

The dispatcher selects only a provider that is configured, eligible for the requested operation, within quota/cost policy, and permitted for the data classification. If no route qualifies, return a clear unavailable result; never fabricate an output.

## Security and governance

- Secrets are stored server-side only. The browser catalogue displays variable names/references, never secret values.
- No API key in HTML, client JavaScript, Git, logs, telemetry, or generated error messages.
- No paid request without an explicit configured budget/approval policy.
- Apply per-provider timeouts, retry limits, rate limits, concurrency caps, and output-size limits.
- Record provider, model, operation, latency, usage, cost estimate, attempts, and normalized outcome in the audit trail.
- Review data retention, training use, geographic processing, copyright/licensing and output rights before production use.
- Consumer web credits and unofficial wrappers are not treated as official API access.
- The UI status remains DISCOVERED or REVIEW REQUIRED until an authenticated capability test succeeds.

## Current implementation scope

Version 0.1 provides the standalone catalogue UI, category filters, search, official-resource links, environment-variable reference names, and explicit unverified status labels. It does not yet store credentials, call external generation APIs, create media jobs, or claim live provider connectivity.

Next implementation stages:
1. Persist the catalogue as structured server-side registry data.
2. Add separate adapter packages for Image, Video, Music, TTS and STT.
3. Add authenticated server routes and a job/asset lifecycle for asynchronous providers.
4. Add secret references, quota/cost policy, audit events and capability-specific verification.
5. Connect JARVISER task classification to the relevant capability registry.
