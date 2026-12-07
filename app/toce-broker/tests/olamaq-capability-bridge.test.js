import test from "node:test";
import assert from "node:assert/strict";
import { buildOlamaqCapabilitySnapshot } from "../olamaq-capability-bridge.js";

const node = (overrides = {}) => ({
  schema_version: "1.0",
  node_id: "node-001",
  provider_id: "provider-001",
  region: "europe",
  capabilities: ["gpu-inference", "video-generation"],
  accepted_data_classes: ["PUBLIC"],
  explicit_opt_in: true,
  isolation_attested: true,
  verification_status: "UNVERIFIED",
  last_heartbeat_ms: null,
  ...overrides
});
const offer = (overrides = {}) => ({
  schema_version: "1.0",
  id: "offer-001",
  provider_id: "provider-001",
  region: "europe",
  capabilities: ["gpu-inference"],
  accepts_data_class: "PUBLIC",
  explicit_opt_in: true,
  isolation_attested: true,
  verification_status: "UNVERIFIED",
  price_per_unit: null,
  last_heartbeat_ms: null,
  latency_ms: null,
  ...overrides
});

test("converts TOCE node and offer declarations into OLAMAQ v0.6 snapshot shape", () => {
  const snapshot = buildOlamaqCapabilitySnapshot({ nodes: [node()], offers: [offer()] });
  assert.equal(snapshot.project, "TOCE Capability Snapshot");
  assert.ok(Array.isArray(snapshot.nodes));
  assert.ok(Array.isArray(snapshot.edges));
  assert.ok(snapshot.nodes.some((item) => item.id === "toce:policy" && item.type === "execution-policy"));
  assert.ok(snapshot.nodes.some((item) => item.id === "provider:provider-001"));
  assert.ok(snapshot.nodes.some((item) => item.id === "node:node-001"));
  assert.ok(snapshot.nodes.some((item) => item.id === "offer:offer-001"));
  for (const item of snapshot.nodes) {
    assert.equal(typeof item.id, "string");
    assert.equal(typeof item.type, "string");
    assert.ok(Array.isArray(item.interfaces));
    assert.ok(Array.isArray(item.dependencies));
    assert.ok(item.metadata && typeof item.metadata === "object");
  }
});

test("bridge labels declared capabilities as unverified and never reports runtime health", () => {
  const snapshot = buildOlamaqCapabilitySnapshot({ nodes: [node()], offers: [offer()] });
  const compute = snapshot.nodes.filter((item) => item.type === "compute-node" || item.type === "compute-offer");
  assert.ok(compute.every((item) => item.metadata.analysis_status === "UNVERIFIED"));
  assert.ok(compute.every((item) => item.metadata.evidence_status === "DECLARED_NOT_PROBED"));
  assert.ok(compute.every((item) => item.metadata.runtime_status === "UNKNOWN"));
  assert.ok(compute.every((item) => item.metadata.health_check_performed === false));
  assert.equal(snapshot.metadata.runtime_probes_performed, false);
  assert.equal(snapshot.metadata.provider_calls_performed, false);
  assert.equal(snapshot.metadata.dispatch_performed, false);
  assert.equal(snapshot.metadata.spend_authorized, false);
});

test("nullable unknown price and heartbeat survive the bridge without becoming zero", () => {
  const snapshot = buildOlamaqCapabilitySnapshot({ offers: [offer()] });
  const item = snapshot.nodes.find((entry) => entry.id === "offer:offer-001");
  assert.equal(item.metadata.price_status, "UNKNOWN");
  assert.equal(item.metadata.last_heartbeat_ms, null);
  assert.equal(item.metadata.latency_ms, null);
});

test("provider declarations are deduplicated across node and offer manifests", () => {
  const snapshot = buildOlamaqCapabilitySnapshot({ nodes: [node()], offers: [offer()] });
  assert.equal(snapshot.nodes.filter((item) => item.id === "provider:provider-001").length, 1);
});

test("bridge refuses policies that enable dispatch, paid execution or nonzero spend", () => {
  assert.throws(() => buildOlamaqCapabilitySnapshot({
    policy: { mode: "LIVE", dispatch_enabled: true, paid_execution_enabled: false, default_spend_limit: 0 }
  }), /requires dispatch disabled/);
  assert.throws(() => buildOlamaqCapabilitySnapshot({
    policy: { mode: "DRY_RUN", dispatch_enabled: false, paid_execution_enabled: true, default_spend_limit: 0 }
  }), /requires dispatch disabled/);
  assert.throws(() => buildOlamaqCapabilitySnapshot({
    policy: { mode: "DRY_RUN", dispatch_enabled: false, paid_execution_enabled: false, default_spend_limit: 1 }
  }), /requires dispatch disabled/);
});

test("bridge rejects malformed manifest collections and missing identities", () => {
  assert.throws(() => buildOlamaqCapabilitySnapshot({ nodes: {} }), /must be arrays/);
  assert.throws(() => buildOlamaqCapabilitySnapshot({ nodes: [{ ...node(), node_id: "" }] }), /node_id/);
  assert.throws(() => buildOlamaqCapabilitySnapshot({ offers: [{ ...offer(), provider_id: "" }] }), /provider_id/);
});

test("capabilities and policy edges remain declarative rather than execution commands", () => {
  const snapshot = buildOlamaqCapabilitySnapshot({ nodes: [node()], offers: [offer()] });
  const nodeEntry = snapshot.nodes.find((item) => item.id === "node:node-001");
  assert.deepEqual(nodeEntry.interfaces, ["capability:gpu-inference", "capability:video-generation"]);
  assert.deepEqual(nodeEntry.dependencies, ["provider:provider-001"]);
  assert.ok(snapshot.edges.some((edge) => edge.from === "node:node-001" && edge.to === "provider:provider-001"));
});

test("bridge rejects duplicate node and offer manifest identifiers", () => {
  assert.throws(() => buildOlamaqCapabilitySnapshot({
    nodes: [node(), node({ provider_id: "provider-002" })]
  }), /Duplicate node manifest id/);
  assert.throws(() => buildOlamaqCapabilitySnapshot({
    offers: [offer(), offer({ provider_id: "provider-002" })]
  }), /Duplicate offer manifest id/);
});
