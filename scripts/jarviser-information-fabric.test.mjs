import test from "node:test";
import assert from "node:assert/strict";
import { createInformationFabric, INFORMATION_FABRIC_MODULES, INFORMATION_FABRIC_FLAGS } from "../app/jarviser-information-fabric.js";

test("Information Fabric is disabled by default and performs no external work", () => {
  const status = createInformationFabric({}).getStatus();
  assert.equal(status.status, "DISABLED");
  assert.equal(status.operating_mode, "READ_ONLY");
  assert.equal(status.capabilities.source_connections, false);
  assert.equal(status.capabilities.collection, false);
  assert.equal(status.capabilities.persistence, false);
  assert.equal(status.capabilities.external_actions, false);
  assert.equal(status.modules.length, 12);
  assert.ok(INFORMATION_FABRIC_FLAGS.every(key => status.flags[key] === false));
});

test("Enabling the master flag does not imply working connectors or verification", () => {
  const status = createInformationFabric({ JARVISER_FABRIC_ENABLED: "true" }).getStatus();
  assert.equal(status.status, "CONFIGURED_NOT_PROBED");
  assert.ok(status.modules.every(item => item.status === "NOT_IMPLEMENTED"));
  assert.equal(status.evidence.connectors_probed, 0);
  assert.equal(status.evidence.verified_records, 0);
});

test("All twelve agreed Fabric modules are represented", () => {
  assert.equal(INFORMATION_FABRIC_MODULES.length, 12);
  assert.ok(INFORMATION_FABRIC_MODULES.includes("VERIFICATION_ENGINE"));
  assert.ok(INFORMATION_FABRIC_MODULES.includes("AUDIT_TRACE"));
});
