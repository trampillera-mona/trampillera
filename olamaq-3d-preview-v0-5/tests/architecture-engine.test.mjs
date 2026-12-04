import test from "node:test";
import assert from "node:assert/strict";
import { parseArchitectureJSON, parseOutline, analyzeArchitecture, validateContracts } from "../src/architecture-engine.mjs";
import { readFile } from "node:fs/promises";

test("imports the bundled Nextimmo architecture", async () => {
  const sample = JSON.parse(await readFile(new URL("../data/nextimmo-sample.json", import.meta.url), "utf8"));
  const report = analyzeArchitecture(parseArchitectureJSON(sample));
  assert.ok(report.counts.nodes > 50);
  assert.equal(report.counts.roots, 12);
});
test("parses indented markdown outline", () => {
  const tree = parseOutline("Nextimmo\n  World Registry\n    Countries\n  Asset Registry");
  assert.equal(tree.roots[0].children.length, 2);
});
test("rejects malformed JSON architecture", () => {
  assert.throws(() => parseArchitectureJSON({ title: "bad" }), /roots/);
});
test("detects exact duplicate labels", () => {
  const a = parseArchitectureJSON({ roots: [{ label: "A", children: [{ label: "Germany" }] }, { label: "B", children: [{ label: "Germany" }] }] });
  assert.ok(analyzeArchitecture(a).findings.some(f => f.code === "EXACT_DUPLICATE"));
});
test("detects near duplicate labels", () => {
  const a = parseArchitectureJSON({ roots: [{ label: "A", children: [{ label: "Virtual property marketplace" }, { label: "Virtual properties marketplace" }] }] });
  assert.ok(analyzeArchitecture(a).findings.some(f => f.code === "NEAR_DUPLICATE"));
});
test("flags token ownership confusion", () => {
  const a = parseArchitectureJSON({ roots: [{ label: "NFT ownership" }] });
  assert.ok(analyzeArchitecture(a).findings.some(f => f.code === "TOKEN_OWNERSHIP"));
});
test("flags embassy extraterritoriality misconception", () => {
  const a = parseArchitectureJSON({ roots: [{ label: "Embassy real estate" }] });
  assert.ok(analyzeArchitecture(a).findings.some(f => f.code === "EXTRATERRITORIALITY"));
});
test("keeps speculative objects out of real-existing class", () => {
  const a = parseArchitectureJSON({ roots: [{ label: "Wormholes" }] });
  assert.equal(a.roots[0].realityClass, "FICTIONAL_OR_THEORETICAL");
});
test("contract checker does not claim runtime verification", () => {
  const [good, unknown] = validateContracts([{ producerType: "geojson", consumerType: "geojson" }, { producerType: "api", consumerType: "database" }]);
  assert.equal(good.status, "CONFORMANCE_PASSED");
  assert.equal(unknown.status, "UNVERIFIED");
  assert.match(good.evidence, /no runtime connection/);
});
test("report includes evidence limitations", () => {
  const report = analyzeArchitecture(parseArchitectureJSON({ roots: [{ label: "Test" }] }));
  assert.ok(report.limitations.length >= 4);
  assert.equal(report.summary.unverifiedNodes, 1);
});
