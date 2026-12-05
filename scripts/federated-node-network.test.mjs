import test from "node:test";
import assert from "node:assert/strict";
import { TRIT, normalizeTrit, tritNot, tritAnd, tritOr, resolveApproval } from "../app/federation/ternary.js";
import { createFederatedNodeNetwork, validateNodeDescriptor } from "../app/federation/node-network.js";

test("balanced ternary values are restricted to -1, 0 and +1", () => {
  assert.deepEqual([normalizeTrit(-1), normalizeTrit(0), normalizeTrit(1)], [-1, 0, 1]);
  assert.throws(() => normalizeTrit(2), /TRIT_MUST/);
  assert.deepEqual([tritNot(-1), tritNot(0), tritNot(1)], [1, 0, -1]);
});

test("three-valued AND and OR preserve unknown state", () => {
  assert.equal(tritAnd(1, 0), 0);
  assert.equal(tritAnd(-1, 0), -1);
  assert.equal(tritOr(-1, 0), 0);
  assert.equal(tritOr(1, 0), 1);
});

test("approval requires unanimous positive signals and negative veto wins", () => {
  assert.equal(resolveApproval([1, 1]).status, "APPROVED");
  assert.equal(resolveApproval([1, 0]).status, "PENDING");
  assert.equal(resolveApproval([]).status, "PENDING");
  assert.equal(resolveApproval([1, -1, 0]).status, "REJECTED");
});

test("node descriptors validate and default to unknown and unverified", () => {
  const node = validateNodeDescriptor({ id: "WORLD_NODE", role: "WORLD INTELLIGENCE" });
  assert.equal(node.ternaryState, TRIT.UNKNOWN);
  assert.equal(node.trust, "UNVERIFIED");
  assert.equal(validateNodeDescriptor({ id: "SPOOFED_NODE", role: "TEST", trust: "VERIFIED" }).trust, "UNVERIFIED");
  assert.throws(() => validateNodeDescriptor({ id: "bad id", role: "WORLD" }), /NODE_ID_INVALID/);
});

test("federated mesh routes only over authorized relay links", () => {
  const mesh = createFederatedNodeNetwork();
  mesh.registerNode({ id: "JARVISER_CORE", role: "ORCHESTRATOR", publishTopics: ["world.events"] });
  mesh.registerNode({ id: "RIMA_NODE", role: "ANALYSIS", canRelay: true });
  mesh.registerNode({ id: "WORLD_NODE", role: "WORLD INTELLIGENCE", subscribeTopics: ["world.events"] });
  mesh.connectNodes("JARVISER_CORE", "RIMA_NODE");
  mesh.connectNodes("RIMA_NODE", "WORLD_NODE");
  const result = mesh.routeMessage({
    from: "JARVISER_CORE", to: "WORLD_NODE", topic: "world.events",
    decision: 0, payload: { event: "sample", classification: "UNVERIFIED" },
    sourceRefs: ["fixture://world-event-001"]
  });
  assert.equal(result.delivered, true);
  assert.deepEqual(result.envelope.route, ["JARVISER_CORE", "RIMA_NODE", "WORLD_NODE"]);
  assert.equal(mesh.getInbox("WORLD_NODE").length, 1);
  assert.equal(mesh.snapshot().externalSideEffects, false);
});

test("unapproved intermediate nodes cannot relay messages", () => {
  const mesh = createFederatedNodeNetwork();
  mesh.registerNode({ id: "SOURCE_NODE", role: "SOURCE", publishTopics: ["earth.data"] });
  mesh.registerNode({ id: "MIDDLE_NODE", role: "MIDDLE" });
  mesh.registerNode({ id: "TARGET_NODE", role: "TARGET", subscribeTopics: ["earth.data"] });
  mesh.connectNodes("SOURCE_NODE", "MIDDLE_NODE");
  mesh.connectNodes("MIDDLE_NODE", "TARGET_NODE");
  assert.equal(mesh.routeMessage({ from: "SOURCE_NODE", to: "TARGET_NODE", topic: "earth.data", payload: {} }).delivered, false);
});

test("topic permissions are enforced on publisher and subscriber", () => {
  const mesh = createFederatedNodeNetwork();
  mesh.registerNode({ id: "SOURCE_NODE", role: "SOURCE" });
  mesh.registerNode({ id: "TARGET_NODE", role: "TARGET", subscribeTopics: ["earth.data"] });
  mesh.connectNodes("SOURCE_NODE", "TARGET_NODE");
  assert.throws(() => mesh.routeMessage({ from: "SOURCE_NODE", to: "TARGET_NODE", topic: "earth.data", payload: {} }), /PUBLISH_NOT_ALLOWED/);
});

test("unknown evidence is never upgraded to verified by message routing", () => {
  const mesh = createFederatedNodeNetwork();
  mesh.registerNode({ id: "SOURCE_NODE", role: "SOURCE", publishTopics: ["world.events"] });
  mesh.registerNode({ id: "TARGET_NODE", role: "TARGET", subscribeTopics: ["world.events"] });
  mesh.connectNodes("SOURCE_NODE", "TARGET_NODE");
  const result = mesh.routeMessage({ from: "SOURCE_NODE", to: "TARGET_NODE", topic: "world.events", payload: { claim: "unconfirmed" }, evidenceStatus: "VERIFIED" });
  assert.equal(result.envelope.evidenceStatus, "UNVERIFIED");
  assert.equal(result.envelope.claimedEvidenceStatus, "VERIFIED");
});

test("message size and TTL are bounded", () => {
  const mesh = createFederatedNodeNetwork();
  mesh.registerNode({ id: "SOURCE_NODE", role: "SOURCE", publishTopics: ["test.data"] });
  mesh.registerNode({ id: "TARGET_NODE", role: "TARGET", subscribeTopics: ["test.data"] });
  mesh.connectNodes("SOURCE_NODE", "TARGET_NODE");
  assert.throws(() => mesh.routeMessage({ from: "SOURCE_NODE", to: "TARGET_NODE", topic: "test.data", ttl: 99, payload: {} }), /MESSAGE_TTL_INVALID/);
  assert.throws(() => mesh.routeMessage({ from: "SOURCE_NODE", to: "TARGET_NODE", topic: "test.data", payload: { blob: "x".repeat(17000) } }), /PAYLOAD_TOO_LARGE/);
});

test("network does not expose a worker or external action capability", () => {
  const mesh = createFederatedNodeNetwork();
  assert.deepEqual(Object.keys(mesh).sort(), ["connectNodes", "getInbox", "registerNode", "routeMessage", "snapshot"]);
  assert.equal(mesh.snapshot().transport, "IN_MEMORY_SIMULATION");
  assert.equal(mesh.snapshot().externalSideEffects, false);
});
