# AQUARELLE — Security, Privacy, Rights and Provenance

## 1. Identity and access
Authenticate every user and service. Authorize every project, asset, job and publication operation server-side. Scope access by tenant, organization, project role and ownership. Apply least privilege to workers and provider adapters. Do not trust client-supplied owner IDs or storage keys. Audit administrative and rights-sensitive actions.

## 2. Secrets
Store provider credentials server-side in environment secrets or a suitable secret manager. Never commit API keys, access tokens, signed URLs or private configuration to Git. Never expose credentials to browser JavaScript or logs. Support credential rotation and revocation.

## 3. Upload and processing security
Enforce file size, duration and format limits. Validate content using inspection, not only extension. Generate safe internal filenames. Scan or quarantine suspicious uploads according to available tooling. Process untrusted media in restricted workers. Apply CPU, memory, disk, network and execution-time limits. Prevent path traversal and arbitrary command execution. Avoid shell interpolation; pass validated arguments to process APIs. Keep temporary files isolated and clean them under a defined policy.

## 4. Storage and privacy
Encrypt transport. Use private buckets/containers by default. Use short-lived signed URLs for authorized access. Separate originals, derivatives, previews and temporary job data. Provide retention and deletion policy. Document backups and restore procedures. Do not use customer assets for model training unless a separate explicit lawful opt-in exists.

## 5. Copyright and provenance
Record creator and contributors, upload/source origin, asset checksum and timestamps, licence and permitted use, consent for likeness/voice, AI provider/model and generation metadata, derivation relationships, edits and version history, publication and transfer records.

Statuses must distinguish verified evidence, creator-declared information and unknown provenance. Do not infer ownership solely from possession of a file.

## 6. Likeness, voice and brands
Require appropriate consent for voice cloning and identifiable likeness workflows. Do not imply a brand partnership, official product feed or endorsement without authorization. Keep brand marks and supplied brand assets subject to their licences. Label virtual previews as approximations where real-world outcomes may differ.

## 7. Human approvals
Require explicit approval for chargeable generation or processing beyond configured free limits, external sharing or collaboration invitations, rights-sensitive use of third-party assets, publishing/distribution and commercial licensing or transfer of rights.

## 8. Audit events
Record actor, action, resource, timestamp, decision, relevant job/publication ID and outcome. Redact secrets and avoid unnecessary retention of sensitive creative content in logs.
