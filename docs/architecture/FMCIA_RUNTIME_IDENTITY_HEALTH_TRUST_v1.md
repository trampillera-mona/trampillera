# FMCIA Runtime Identity, Health and Trust Contract v1

**Status:** Contract proposal only. No runtime identity, key, heartbeat receiver or activation endpoint is provisioned by this document.

## 1. Identity separation

Every core has a stable manifest identity (`metadata.key`). Every deployed instance has a separate runtime instance identity. Every caller authenticates as a service identity issued by the platform trust authority. These are distinct objects:

- Core manifest: what the core is allowed to do.
- Runtime instance: where a specific copy is running and what health it reports.
- Service identity: who is calling and which target/capabilities it has been granted.
- Runtime state: short-lived observation; never a permission grant.

No secret, bearer token, private key or shared HMAC key belongs in a manifest or runtime-state document.

## 2. Runtime heartbeat contract

Schema: `schemas/federated-core-runtime-state-v1.schema.json`.

A runtime-state record carries:
- stable core key and unique instance ID;
- runtime version, environment, issuer identity and monotonic sequence;
- lifecycle state and explicit health-check outcomes;
- observation time and short validity deadline;
- capabilities actually exposed by the instance;
- bounded resource usage;
- cryptographic attestation metadata.

The record is not trusted merely because it is valid JSON. A future receiver must verify signature, key ownership, issuer status, replay/sequence protection, expiry and capability subset against the approved manifest. The current implementation has no heartbeat receiver and no signature verifier.

## 3. Health and lifecycle policy

- `PROPOSED`: declaration only; never dispatchable.
- `REGISTERED`: Operator-approved core identity exists; not necessarily configured.
- `CONFIGURED`: required dependencies and policy are configured; still not necessarily enabled.
- `ENABLED`: Operator-approved activation state; health checks may still fail.
- `HEALTHY`: fresh, attested heartbeat and all mandatory probes pass.
- `DEGRADED`: core may be visible for diagnostics but must not receive new work by default.
- `FAILED`: no new work; retain diagnostics and audit.
- `DISABLED`: no dispatch, regardless of heartbeat.
- `RETIRED`: terminal state; identity and historical audit are retained.

A core cannot promote itself from PROPOSED to REGISTERED, CONFIGURED or ENABLED. Only the Operator/trust authority may approve these transitions. Health probes may report HEALTHY, DEGRADED or FAILED only after attestation and freshness checks.

## 4. Capability and resource constraints

The runtime capability list must be a subset of the manifest declaration and a subset of the grants issued to that instance. It cannot widen the manifest. The runtime budget cannot exceed the manifest budget or the platform-level budget. A receiver independently authorizes each message.

## 5. Replay, revocation and expiry

A future heartbeat receiver must reject:
- expired or future-dated observations outside the allowed clock skew;
- repeated or lower sequence numbers for an instance;
- unknown/revoked issuer or key IDs;
- invalid signatures;
- unknown core keys or capabilities outside the manifest;
- stale instance IDs after rotation/revocation.

Credentials must be rotatable and revocable without editing manifests. Audit records must retain issuer, key ID, instance ID, sequence, decision and timestamp, but never the secret or raw credential.

## 6. Current status

Implemented on the FMCIA feature branch:
- declarative core registry;
- read-only registry API and Control Plane view;
- pure capability policy resolver;
- bridge envelope validation and receiver-side authorization contract.

Not implemented:
- service identity issuer/rotation;
- signature verification or heartbeat receiver;
- trusted persistent runtime-state store;
- replay/revocation registry;
- authenticated core-to-core transport;
- durable per-message audit integration.

No core is currently activated by these contracts. The next implementation step is to align the shared migration sequence with the other open TRAMPILLERA branches, then add isolated persistence and identity tests before any production migration.
