# TRAMPILLERA Federated Node Network — TNP v0.1

**Status:** isolated prototype; in-memory simulation only; not deployed.  
**Branch:** `feat/federated-node-network-ternary-v01`

## Purpose

Define a small, auditable node protocol for connecting independently scoped TRAMPILLERA capabilities without turning them into one monolithic process.

## Initial node roles

- `JARVISER_CORE`: registry, orchestration and policy boundary.
- `WORLD_NODE`: world events and diplomatic context.
- `SECURITY_NODE`: security research and incident context.
- `ECONOMY_NODE`: markets, energy, trade and logistics.
- `EARTH_NODE`: geography, climate and Earth-observation data.
- `PLANET_NODE`: PLANET ORCHESTRATOR / Planet Forge.
- `RIMA_NODE`: research, synthesis and relationship discovery.
- `OLAMAQ_NODE`: compute and storage coordination.
- `JTIE_NODE`: JARVISER Ternary Intelligence Engine experiments.
- `WIDOW_YUMCO_NODE`: Setun-inspired local ternary research node.
- `ARTMER_NODE` and `SDT5D_NODE`: world/runtime and spatial integration adapters.

These are proposed logical identities, not claims that all nodes are deployed or online.

## Message envelope

A TNP message has a sender, recipient, topic, bounded payload, ternary decision signal, source references, evidence status, creation time, TTL and route. Publishers and subscribers must explicitly allow the topic. Intermediate nodes must explicitly opt in to relay. The v0.1 implementation uses an in-memory graph and inboxes; no sockets, remote calls, queue consumers or background workers are enabled.

## Ternary compatibility

The protocol carries the prior Setun-inspired balanced ternary state:

- `-1`: negative / reject / veto.
- `0`: unknown / neutral / standby.
- `+1`: positive / accept / support.

The logic helpers use strong Kleene three-valued logic. Approval resolution is conservative: any negative signal vetoes; unanimous positive signals approve; unknown or missing signals remain pending. This is not arithmetic on balanced-ternary numerals and is not permission to execute an action.

## Trust and governance

- Incoming evidence defaults to `UNVERIFIED`; routing never upgrades evidence.
- `VERIFIED` is an explicit caller-supplied review label, not a claim that the prototype independently verified sources.
- No arbitrary URL fetching, external side effects, model training, publishing or infrastructure mutation.
- A positive ternary signal does not bypass JARVISER policy or human approval.
- Node IDs, topics, message size and hop count are bounded.

## Current tests

The deterministic test suite covers ternary truth operations, conservative approval resolution, node descriptor validation, permitted relay paths, topic ACLs, evidence-state preservation, message-size and TTL limits, and the absence of external-action APIs.

## Next gates

1. Review protocol and node identities.
2. Add signed node identity and key rotation before any remote transport.
3. Add durable event storage and replay protection before persistent operation.
4. Add authenticated transport, per-node capability grants and revocation.
5. Add human-reviewed adapters for RIMA, OLAMAQ, ARTMer, SDT5D+ and PLANET.
6. Keep all remote execution, autonomous fine-tuning and production deployment disabled until separately approved.
