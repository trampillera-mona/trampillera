import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

const server = await readFile(new URL("../app/server.js", import.meta.url), "utf8");
const migration = await readFile(new URL("../app/migrations/0021_ministry_organization_and_work_queue.sql", import.meta.url), "utf8");
const page = await readFile(new URL("../app/public/control/ministry/index.html", import.meta.url), "utf8");

test("Ministry API routes are behind the existing administrator guard", () => {
  const guard = server.indexOf('app.use("/api/control", requireAuth, requireAdmin);');
  for (const route of [
    'app.get("/api/control/ministry/registry"',
    'app.get("/api/control/ministry/work-orders"',
    'app.post("/api/control/ministry/staff-role-assignments"',
    'app.post("/api/control/ministry/work-orders"',
    'app.post("/api/control/ministry/work-orders/:id/assign"',
    'app.post("/api/control/ministry/work-orders/:id/status"'
  ]) assert.ok(guard >= 0 && server.indexOf(route) > guard, route + " must be admin protected");
});

test("Ministry registry reads only registered units, roles and explicit staff assignments", () => {
  assert.match(server, /FROM ministry_units u/);
  assert.match(server, /FROM ministry_role_queues r/);
  assert.match(server, /FROM ministry_staff_role_assignments a JOIN employees e/);
  assert.match(server, /staffIdentitiesInvented:false/);
  assert.match(server, /legacyEmployeeLabelsRewritten:false/);
});

test("Ministry work orders are role-queue first and direct assignment requires an active role mapping", () => {
  assert.match(server, /FROM employees e JOIN ministry_staff_role_assignments a ON a.employee_id=e.id/);
  assert.ok(server.includes("a.role_key=$2 AND a.status='ACTIVE'"));
  assert.match(server, /employeeId===null\?"QUEUED":"ASSIGNED"/);
  assert.match(server, /No staff identity was fabricated/);
});

test("work-order state transitions are explicit and do not imply news publication", () => {
  assert.match(server, /QUEUED:\["HOLD","CANCELLED"\]/);
  assert.match(server, /Only queued or held work orders can be assigned/);
  assert.match(server, /SUBMITTED:\["VERIFIED","REJECTED","HOLD"\]/);
  assert.match(server, /VERIFIED:\[\],CANCELLED:\[\]/);
  assert.match(page, /Task state is separate from news verification and publication approval/);
});

test("Ministry work-order events are protected by an append-only database trigger", () => {
  assert.match(migration, /CREATE TABLE IF NOT EXISTS ministry_work_order_events/);
  assert.match(migration, /BEFORE UPDATE OR DELETE ON ministry_work_order_events/);
  assert.match(migration, /RAISE EXCEPTION 'Ministry work-order events are append-only'/);
});

test("organizational catalogue seeds units and role queues without creating employees", () => {
  assert.match(migration, /INSERT INTO ministry_units/);
  assert.match(migration, /INSERT INTO ministry_role_queues/);
  assert.match(migration, /'defence-security'/);
  assert.match(migration, /'real-estate-urban'/);
  assert.match(migration, /'gaming-interactive'/);
  assert.match(migration, /'emerging-topics'/);
  assert.doesNotMatch(migration, /INSERT INTO employees/i);
  assert.doesNotMatch(migration, /INSERT INTO ministry_staff_role_assignments/i);
});

test("Ministry dashboard inline JavaScript parses and exposes the role-queue work desk", () => {
  const scripts = [...page.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
    .filter(match => !/\bsrc\s*=/.test(match[1]));
  assert.ok(scripts.length > 0);
  for (const [index, script] of scripts.entries()) {
    assert.doesNotThrow(() => new vm.Script(script[2], { filename: `ministry-inline-${index}.js` }));
  }
  assert.match(page, /ministryWorkForm/);
  assert.match(page, /CREATE ROLE-QUEUE WORK ORDER/);
  assert.match(page, /No employee or agent identity is generated automatically/);
  assert.match(page, /ministryStaffRoleForm/);
  assert.match(page, /\/api\/control\/ministry\/staff-role-assignments/);
  assert.match(page, /\/api\/control\/ministry\/work-orders\/"\+item\.id\+"\/assign/);
  assert.match(page, /ministryEmployees\.filter/);
  assert.match(page, /No active employee registered for this role queue/);
  assert.match(page, /\/api\/control\/team\/employees/);

});
