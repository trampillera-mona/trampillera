# OLAMAQ v0.6 — Universal Architecture Intelligence Engine

Isolated architecture comparison workbench. Based on the v0.5 architecture-import baseline; the v0.5 directory and deployment remain unchanged.

## Run
- `npm test`
- `npm start`

## Capabilities
- Compare architecture snapshots and report added, removed, and changed nodes and edges.
- Detect cross-project identifier overlaps and incompatible declared interfaces.
- Find missing dependencies and dependency cycles.
- Suggest common missing capabilities as heuristic, unverified candidates.
- Record append-only in-session change events with UTC timestamps and SHA-256 snapshot hashes.
- Export JSON reports.

## Evidence boundary
All analysis is structural. Cross-project overlap and interface findings are metadata checks, not live integration tests. Suggestions are heuristic and `UNVERIFIED`. Session history is in-memory and resets when the page reloads; it is not durable audit storage. No legal title, property facts, runtime behavior, cryptographic protocol, blockchain transaction, or quantum computation is verified.
