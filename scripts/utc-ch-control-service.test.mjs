import test from "node:test";
import assert from "node:assert/strict";
import { createUtcChControlService, DEFAULT_UTC_CH_CONTROL_SERVERS } from "../app/utc-ch-control-service.js";

const sample = (offsetMs, delayMs = 8, stratum = 1) => ({
  offsetMs, delayMs, roundTripMs: delayMs + 2, stratum
});

test("UTC(CH) monitor uses the three independent METAS control hosts", () => {
  assert.deepEqual(DEFAULT_UTC_CH_CONTROL_SERVERS, ["ntp11.metas.ch", "ntp12.metas.ch", "ntp13.metas.ch"]);
});

test("UTC(CH) monitor synchronizes only after independent METAS quorum agrees", async () => {
  const service = createUtcChControlService({
    servers: ["metas-a", "metas-b", "metas-c"],
    samplesPerServer: 3,
    sampleIntervalMs: 0,
    query: async host => sample(host === "metas-a" ? 4 : host === "metas-b" ? 5 : 4.5)
  });
  const result = await service.refresh();
  assert.equal(result.status, "SYNCHRONIZED");
  assert.equal(result.authority, "UTC(CH)");
  assert.equal(result.role, "INDEPENDENT_CONTROL_NOT_CLOCK_AUTHORITY");
  assert.equal(result.sampleCount, 9);
  assert.equal(result.acceptedSamples, 9);
  assert.ok(result.crossServerSpreadMs <= 100);
  assert.equal(result.offsetMs, 4.5);
});

test("one responding METAS host is degraded and never promoted to authority", async () => {
  const service = createUtcChControlService({
    servers: ["metas-a", "metas-b", "metas-c"],
    samplesPerServer: 3,
    sampleIntervalMs: 0,
    query: async host => {
      if (host !== "metas-a") throw new Error("UDP/123 unavailable");
      return sample(4);
    }
  });
  const result = await service.refresh();
  assert.equal(result.status, "DEGRADED");
  assert.equal(result.authority, "UTC(CH)");
  assert.equal(result.role, "INDEPENDENT_CONTROL_NOT_CLOCK_AUTHORITY");
  assert.equal(result.acceptedSamples, 3);
  assert.match(result.reason, /at least 2 are required/);
});

test("disagreeing METAS sources are reported as degraded", async () => {
  const service = createUtcChControlService({
    servers: ["metas-a", "metas-b"],
    samplesPerServer: 3,
    sampleIntervalMs: 0,
    query: async host => sample(host === "metas-a" ? 0 : 300)
  });
  const result = await service.refresh();
  assert.equal(result.status, "DEGRADED");
  assert.match(result.reason, /disagree/);
});

test("default control cycle collects five samples from each METAS host", async () => {
  let calls = 0;
  const service = createUtcChControlService({
    sampleIntervalMs: 0,
    query: async () => { calls += 1; return sample(4); }
  });
  const result = await service.refresh();
  assert.equal(calls, 15);
  assert.equal(result.sampleCount, 15);
  assert.equal(result.acceptedSamples, 15);
  assert.equal(result.status, "SYNCHRONIZED");
});
