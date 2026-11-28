# WORLDS & PLAY — Asset Protection and Release Integrity

**Standard:** TMP-BPS-STD-001  
**Scope:** original maps, SVG artwork, HTML pages, lore, structured data, printable kits and scenario material.  
**Status:** implementation policy; not a legal opinion or a claim of completed trademark/copyright registration.

## 1. Protection layers

1. **Identity:** every release asset receives a stable, unique asset ID and canonical repository path in `provenance/registry.json`.
2. **Integrity:** release tooling computes SHA-256 digests from the exact files shipped. A digest detects byte changes; by itself it does not prove who created a file or when.
3. **Attribution:** visible product pages and printable exports carry TRAMPILLERA / WORLDS & PLAY attribution, asset ID and version where practical.
4. **Version history:** source files remain in Git; release commits and pull requests provide a reviewable change history.
5. **Authenticity:** where supported, publish C2PA manifests and sign release manifests with a controlled signing key. Keep private keys outside Git, the website bundle, client-side JavaScript and build logs. Rotate and revoke keys under a documented process.
6. **Recovery:** keep independent backups of source, release manifests and signing material; test restoration rather than assuming backups work.
7. **Access control:** use least-privilege GitHub and Render permissions, protect the production branch, review dependencies, and never publish secrets or private partner data.

## 2. Release integrity procedure

- Run the repository checks and the Worlds & Play integrity tool.
- Generate a SHA-256 manifest from the exact release tree.
- Review the diff and confirm each manifest path is expected.
- Commit the manifest with the release candidate.
- Verify the deployed files against the same manifest from an independent client.
- Preserve the commit SHA, manifest, build/deploy identifier and verification result together.

A manifest generated from a mutable working tree is only useful when the verifier knows which release commit it describes. Never silently regenerate a manifest to make a failed verification pass.

## 3. C2PA and signing boundaries

C2PA is a provenance/credentials mechanism for supported media formats and workflows; it is not a universal lock against copying or editing. A valid manifest can support provenance claims but does not automatically establish copyright ownership, exclusive rights or legal registration. SVG, Markdown, JSON and HTML may need a separate signed release manifest rather than an embedded C2PA credential.

Signing keys must be stored in an approved secret manager or offline signing environment. Do not place private keys in the repository, public assets, Render static files, screenshots or client-side code. A public verification key may be distributed with the release.

## 4. Product and safety boundary

MARS-HC-04 is fictional tabletop world-building content. Its diagrams are illustrative, not construction drawings. Do not infer real pressure ratings, radiation shielding, structural capacity, egress compliance, life-support performance or engineering readiness from the artwork.

## 5. What this standard does not claim

- Registry membership is not proof of legal ownership.
- SHA-256 is not a digital signature.
- Git history is not a substitute for a trusted timestamp or legal registration.
- A C2PA manifest is not an anti-copying mechanism.
- A successful deploy is not proof that every public asset has been independently verified.

**Operating rule:** NO SIMULATED SUCCESS. ONLY VERIFIED RESULTS.


<!-- OMP-BPS-STD-002 · TRAMPILLERA / WORLDS & PLAY -->
