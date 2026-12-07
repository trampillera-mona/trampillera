import test from "node:test";
import assert from "node:assert/strict";
import { buildOlamaqCapabilitySnapshot } from "../olamaq-capability-bridge.js";
import {
  normalizeSnapshot,
  analyzeDependencies,
  compareSnapshots
} from "./fixtures/olamaq-intelligence-engine.v0.6.mjs";

const manifests = {
  nodes: [{
    schema_version: "1.0",
    node_id: "node-compat-001",
    provider_id: "provider-compat-001",
    region: "europe",
    capabilities: ["gpu-inference", "video-generation"],
    accepted_data_classes: ["PUBLIC"],
    explicit_opt_in: true,
    isolation_attested: true,
    verification_status: "UNVERIFIED",
    last_heartbeat_ms: null
  }],
  offers: [{
    schema_version: "1.0",
    id: "offer-compat-001",
    provider_id: "provider-compat-001",
    region: "europe",
    capabilities: ["gpu-inference"],
    accepts_data_class: "PUBLIC",
    explicit_opt_in: true,
    isolation_attested: true,
    verification_status: "UNVERIFIED",
    price_per_unit: null,
    last_heartbeat_ms: null,
    latency_ms: null
  }]
};

test("TOCE bridge output is accepted by the pinned OLAMAQ v0.6 normalizer", () => {
  const bridged = buildOlamaqCapabilitySnapshot(manifests);
  const normalized = normalizeSnapshot(bridged, "TOCE Capability Snapshot");
  assert.equal(normalized.schemaVersion, "0.6");
  assert.equal(normalized.nodes.length, bridged.nodes.length);
  assert.equal(normalized.edges.length, bridged.edges.length);
  assert.ok(normalized.nodes.some((node) => node.id === "node:node-compat-001"));
  assert.ok(normalized.nodes.some((node) => node.id === "offer:offer-compat-001"));
});

test("OLAMAQ v0.6 dependency analysis reports no missing references or cycles", () => {
  const bridged = buildOlamaqCapabilitySnapshot(manifests);
  const normalized = normalizeSnapshot(bridged);
  const analysis = analyzeDependencies(normalized);
  assert.deepEqual(analysis.missingDependencies, []);
  assert.deepEqual(analysis.cycles, []);
  assert.equal(analysis.complete, true);
});

test("OLAMAQ v0.6 hashes the normalized TOCE snapshot reproducibly", () => {
  const bridged = buildOlamaqCapabilitySnapshot(manifests);
  const first = normalizeSnapshot(bridged);
  const second = normalizeSnapshot(bridged);
  const diff = compareSnapshots(first, second);
  assert.equal(diff.beforeHash, diff.afterHash);
  assert.deepEqual(diff.nodes, { added: [], removed: [], changed: [] });
  assert.deepEqual(diff.edges, { added: [], removed: [] });
});

test("OLAMAQ v0.6 preserves explicit unverified runtime metadata", () => {
  const normalized = normalizeSnapshot(buildOlamaqCapabilitySnapshot(manifests));
  const compute = normalized.nodes.filter((node) => node.type === "compute-node" || node.type === "compute-offer");
  assert.ok(compute.length > 0);
  assert.ok(compute.every((node) => node.metadata.runtime_status === "UNKNOWN"));
  assert.ok(compute.every((node) => node.metadata.analysis_status === "UNVERIFIED"));
  assert.ok(compute.every((node) => node.metadata.health_check_performed === false));
});
