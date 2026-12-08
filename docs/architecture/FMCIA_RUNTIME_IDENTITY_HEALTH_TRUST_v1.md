# FMCIA Runtime Identity, Health and Trust Contract v1

**Status:** Contract proposal only. No runtime identity, key, heartbeat receiver or activation endpoint is provisioned by this document.

## 1. Identity separation

Every core has a stable manifest identity (`metadata.key`). Every deployed instance has a separate runtime instance identity. Every caller authenticates as a service identity issued by the platform trust authority. These are distinct objects:

- Core manifest: what the core is allowed to do.
- Runtime instance: where a specific copy is running and what health it reports.
- Service identity: who is calling and which target/capabilities it has been granted.
- Runtime state: short-lived observation; never a permission grant.

No secret, bearer token or private key belongs in a manifest or runtime-state document. Runtime instances sign attestations with their private Ed25519 key; the platform stores only trusted public keys. A trust record binds each key to one core, allowed environments, an explicit capability set, validity window, approval actor and revocation state.

## 2. Runtime heartbeat contract

Schema: `schemas/federated-core-runtime-state-v1.schema.json`.

A runtime-state record carries:
- stable core key and unique instance ID;
- runtime version, environment, issuer identity and monotonic sequence;
- lifecycle state and explicit health-check outcomes;
- observation time and short validity deadline;
- capabilities actually exposed by the instance;
- bounded resource usage;
- Ed25519 attestation metadata (key ID and detached signature).

The record is not trusted merely because it is valid JSON. A future receiver must verify signature, key ownership, issuer status, replay/sequence protection, expiry and capability subset against the approved manifest. The schema specifies Ed25519. A pure signing/verifier utility now validates canonical signatures, trusted issuer/key IDs, sequence monotonicity, freshness/TTL, manifest capability subset and HEALTHY probe consistency. There is still no heartbeat receiver, persistent trusted-key registry or durable replay store.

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


## 7. Cryptographic verification boundary

The verifier must check the Ed25519 signature over a canonical representation of the runtime-state record, excluding only the signature bytes. It must then check key ID and issuer against a trusted, active public-key record; core identity against the approved manifest; reported capabilities as a subset of declared capabilities; monotonically increasing sequence; observation freshness; expiry; and HEALTHY probe consistency. Signature validity alone never authorizes execution. Public keys and last accepted sequence must come from a trusted store, not from the incoming record.


## 8. Current implementation slice

The pure utility `app/federated-core-attestation.js` is implemented and tested with ephemeral Ed25519 keys. It does not create or persist keys, issue identities, receive heartbeats, store accepted sequence numbers, or make routing decisions by itself. Production use remains disabled until the trusted public-key/issuer registry, revocation and replay store, authenticated receiver and durable audit are implemented.


## 9. Lifecycle transition authority

The pure state machine `app/federated-core-lifecycle.js` encodes the lifecycle transitions and authority split. Operator-only transitions (registration, configuration, enablement, disablement, retirement and recovery) require an approval reference. Health-monitor transitions (HEALTHY, DEGRADED, FAILED) require a verified attestation. A core instance cannot change its own lifecycle; RETIRED is terminal. The evaluator authorizes a transition for persistence but does not write state or activate a service.


## 10. Persistence foundation

Migration `0022_federated_core_registry.sql` adds schema-only PostgreSQL foundations for core manifest identities, scoped public trust keys, runtime instances, signed heartbeat metadata, lifecycle events, trust-key events and inter-core message audit. Runtime heartbeats, lifecycle events, trust-key events and message audit are append-only, including TRUNCATE protection. Mutation audit rows require an idempotency-key hash, and duplicate idempotency keys are constrained per sender/target/capability. The migration seeds no core, key, instance or worker; it stores no private key, bearer token or raw message payload. It has been added to the feature branch but has not been applied to production.
