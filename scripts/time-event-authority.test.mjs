import test from "node:test";
import assert from "node:assert/strict";
import { createTimeEventAuthority } from "../app/time-event-authority.js";

function createPool() {
  const calls = [];
  return {
    calls,
    async query(sql, values = []) {
      calls.push({ sql, values });
      if (sql.includes("RETURNING id,occurred_at")) return { rows: [{ id: 7, occurred_at: "2026-12-10T00:00:00.000Z" }] };
      if (sql.includes("COUNT(*)::int")) return { rows: [{ total: 7, latest_event_at: "2026-12-10T00:00:00.000Z" }] };
      if (sql.includes("SELECT timer_key")) return { rows: [{ timer_key: "utcua.ntp.refresh", status: "ACTIVE", last_result: {} }] };
      if (sql.includes("SELECT app_key")) return { rows: [{ app_key: "trampillera", status: "ONLINE", last_seen_at: new Date().toISOString() }] };
      return { rows: [] };
    }
  };
}

test("initialization registers timer definitions, heartbeat and an audit event", async () => {
  const pool = createPool();
  const authority = createTimeEventAuthority({
    pool, utcUaTime: { getStatus: () => ({ status: "SYNCHRONIZED" }) }, instanceId: "test-instance"
  });
  await authority.initialize();
  assert.ok(pool.calls.some(call => call.sql.includes("INSERT INTO time_authority_timers")));
  assert.ok(pool.calls.some(call => call.sql.includes("INSERT INTO time_authority_heartbeats")));
  assert.ok(pool.calls.some(call => call.sql.includes("INSERT INTO time_authority_events")));
});

test("event records are parameterized and return a durable event identifier", async () => {
  const pool = createPool();
  const authority = createTimeEventAuthority({
    pool, utcUaTime: { getStatus: () => ({ status: "SYNCHRONIZED" }) }
  });
  const event = await authority.recordEvent("TEST_EVENT", {
    sourceApp: "dil", task: "calendar-check", status: "OK", evidence: { count: 0 }
  });
  assert.equal(event.id, 7);
  const insert = pool.calls.find(call => call.sql.includes("INSERT INTO time_authority_events"));
  assert.equal(insert.values[0], "TEST_EVENT");
  assert.equal(insert.values[1], "dil");
  assert.equal(insert.values[7], JSON.stringify({ count: 0 }));
});

test("status combines UTC authority, timers, heartbeats and journal count", async () => {
  const pool = createPool();
  const authority = createTimeEventAuthority({
    pool, utcUaTime: { getStatus: () => ({ status: "SYNCHRONIZED", timeSource: "UTC(UA) NTP" }) }
  });
  const status = await authority.getStatus();
  assert.equal(status.status, "OPERATIONAL");
  assert.equal(status.timeAuthority.timeSource, "UTC(UA) NTP");
  assert.equal(status.timers[0].timer_key, "utcua.ntp.refresh");
  assert.equal(status.heartbeats[0].status, "ONLINE");
  assert.equal(status.events.total, 7);
});

test("degraded reference clock is surfaced as degraded authority, not hidden", async () => {
  const authority = createTimeEventAuthority({
    pool: createPool(), utcUaTime: { getStatus: () => ({ status: "DEGRADED" }) }
  });
  assert.equal((await authority.getStatus()).status, "DEGRADED");
});

test("stale heartbeat prevents a false operational status", async () => {
  const pool = createPool();
  const originalQuery = pool.query.bind(pool);
  pool.query = async (sql, values) => {
    if (sql.includes("SELECT app_key")) return { rows: [{ app_key: "trampillera", status: "ONLINE", last_seen_at: "2020-01-01T00:00:00.000Z" }] };
    return originalQuery(sql, values);
  };
  const authority = createTimeEventAuthority({ pool, utcUaTime: { getStatus: () => ({ status: "SYNCHRONIZED" }) } });
  assert.equal((await authority.getStatus()).status, "DEGRADED");
});

test("timer failure prevents a false operational status", async () => {
  const pool = createPool();
  const originalQuery = pool.query.bind(pool);
  pool.query = async (sql, values) => {
    if (sql.includes("SELECT timer_key")) return { rows: [{ timer_key: "webcodepath.feed.sync", status: "ACTIVE", last_result: { error: "worker_exit_1" } }] };
    return originalQuery(sql, values);
  };
  const authority = createTimeEventAuthority({ pool, utcUaTime: { getStatus: () => ({ status: "SYNCHRONIZED" }) } });
  assert.equal((await authority.getStatus()).status, "DEGRADED");
});
