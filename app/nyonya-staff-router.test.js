import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { createNyonyaStaffRouter } from "./nyonya-staff-router.js";

function harness(queryImpl) {
  const routes = new Map();
  const router = {
    get(path, ...handlers) { routes.set("GET " + path, handlers); },
    post(path, ...handlers) { routes.set("POST " + path, handlers); }
  };
  const requireEmployee = (_req, _res, next) => next();
  const requireAdmin = (_req, _res, next) => next();
  const pool = { query: queryImpl, async connect() { return { query: queryImpl, release() {} }; } };
  createNyonyaStaffRouter({ express: { Router: () => router }, pool, requireEmployee, requireAdmin });
  return { routes, requireEmployee, requireAdmin };
}

function response() {
  return {
    statusCode: 200,
    headers: {},
    body: undefined,
    status(code) { this.statusCode = code; return this; },
    set(key, value) { this.headers[key] = value; return this; },
    json(value) { this.body = value; return this; }
  };
}

test("employee routes require the employee guard and provisioning routes require platform admin", () => {
  const h = harness(async () => ({ rows: [], rowCount: 0 }));
  for (const key of ["GET /context", "POST /station/select", "GET /station/current", "POST /station/clear"]) {
    assert.equal(h.routes.get(key)[0], h.requireEmployee, key);
  }
  for (const key of [
    "GET /admin/employees", "GET /admin/branches", "GET /admin/branches/:branchId/stations", "POST /admin/branches",
    "POST /admin/branches/:branchId/activate", "POST /admin/branches/:branchId/stations",
    "POST /admin/assignments"
  ]) assert.equal(h.routes.get(key)[0], h.requireAdmin, key);
});

test("context returns only the employee's database assignments", async () => {
  const h = harness(async (sql) => {
    if (sql.includes("FROM employees WHERE id=$1")) {
      return { rowCount: 1, rows: [{ id: "17", display_name: "Test Crew", department: "Service", job_title: "Waiter" }] };
    }
    return { rowCount: 1, rows: [{
      id: "81", role_key: "WAITER", valid_from: "2026-12-01", valid_until: null,
      branch_id: "3", branch_key: "melaka-main", branch_name: "Melaka Main",
      country_code: "MY", timezone: "Asia/Kuala_Lumpur", currency: "MYR",
      station_id: "9", station_key: "SERVICE", station_name: "Service Floor"
    }] };
  });
  const req = { session: { employeeId: "17" } };
  const res = response();
  await h.routes.get("GET /context").at(-1)(req, res, (error) => { if (error) throw error; });
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.employee.id, "17");
  assert.equal(res.body.assignments[0].roleKey, "WAITER");
  assert.equal(res.body.assignments[0].station.key, "SERVICE");
  assert.equal(res.headers["Cache-Control"], "no-store");
});

test("station selection is checked against the employee assignment and audited", async () => {
  const calls = [];
  const h = harness(async (sql) => {
    calls.push(sql);
    if (sql.includes("FROM nyonya_staff_assignments a")) return { rowCount: 1, rows: [{
      id: "81", employee_id: "17", branch_id: "3", station_id: "9", role_key: "WAITER",
      branch_key: "melaka-main", branch_name: "Melaka Main", country_code: "MY",
      timezone: "Asia/Kuala_Lumpur", currency: "MYR", station_key: "SERVICE", station_name: "Service Floor"
    }] };
    return { rowCount: 1, rows: [] };
  });
  const req = { body: { assignmentId: "81" }, session: { employeeId: "17" } };
  const res = response();
  await h.routes.get("POST /station/select").at(-1)(req, res, (error) => { if (error) throw error; });
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.selected, true);
  assert.equal(req.session.nyonyaStaff.assignmentId, "81");
  assert.equal(req.session.nyonyaStaff.branchId, "3");
  assert.ok(calls.some((sql) => sql.includes("INSERT INTO nyonya_staff_audit")));
});

test("station selection rejects an assignment that does not belong to the employee", async () => {
  let auditWritten = false;
  const h = harness(async (sql) => {
    if (sql.includes("INSERT INTO nyonya_staff_audit")) auditWritten = true;
    return { rowCount: 0, rows: [] };
  });
  const req = { body: { assignmentId: "81" }, session: { employeeId: "999" } };
  const res = response();
  await h.routes.get("POST /station/select").at(-1)(req, res, (error) => { if (error) throw error; });
  assert.equal(res.statusCode, 403);
  assert.equal(res.body.selected, undefined);
  assert.equal(req.session.nyonyaStaff, undefined);
  assert.equal(auditWritten, false);
});

test("revoked selected assignment is cleared on current-station revalidation", async () => {
  const h = harness(async () => ({ rowCount: 0, rows: [] }));
  const req = { session: { employeeId: "17", nyonyaStaff: { assignmentId: "81", branchId: "3", stationId: "9" } } };
  const res = response();
  await h.routes.get("GET /station/current").at(-1)(req, res, (error) => { if (error) throw error; });
  assert.equal(res.statusCode, 409);
  assert.equal(res.body.selected, false);
  assert.equal(req.session.nyonyaStaff, undefined);
});

test("admin can list only stations belonging to the requested branch", async () => {
  const h = harness(async (sql, params) => {
    assert.match(sql, /FROM nyonya_stations WHERE branch_id=\$1/);
    assert.deepEqual(params, ["3"]);
    return { rowCount: 1, rows: [{ id: "9", branch_id: "3", station_key: "SERVICE", display_name: "Service Floor", status: "ACTIVE" }] };
  });
  const res = response();
  await h.routes.get("GET /admin/branches/:branchId/stations").at(-1)(
    { params: { branchId: "3" } }, res, (error) => { if (error) throw error; }
  );
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.items[0].id, "9");
  assert.equal(res.body.items[0].branchId, "3");
  assert.equal(res.headers["Cache-Control"], "no-store");
});

test("admin station list rejects malformed branch identifiers", async () => {
  const h = harness(async () => { throw new Error("query must not run"); });
  const res = response();
  await h.routes.get("GET /admin/branches/:branchId/stations").at(-1)(
    { params: { branchId: "0;drop" } }, res, (error) => { if (error) throw error; }
  );
  assert.equal(res.statusCode, 400);
});

test("NYONYA admin and management inline scripts parse and documents close correctly", () => {
  const pages = [
    "./public/nyonya/restaurant/admin/index.html",
    "./public/nyonya/restaurant/management/index.html"
  ];
  for (const relativePath of pages) {
    const html = readFileSync(new URL(relativePath, import.meta.url), "utf8");
    assert.match(html, /<\/body>\s*<\/html>\s*$/i, relativePath + " must close its document");
    const scripts = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)]
      .map((match) => match[1])
      .filter((script) => script.trim());
    assert.ok(scripts.length > 0, relativePath + " must contain an inline controller");
    for (const [index, script] of scripts.entries()) {
      assert.doesNotThrow(() => new vm.Script(script, { filename: relativePath + "#" + index }), relativePath + " inline script " + index);
    }
  }
});

test("NYONYA admin provisioning UI uses existing authenticated APIs and does not seed records", () => {
  const html = readFileSync(new URL("./public/nyonya/restaurant/admin/index.html", import.meta.url), "utf8");
  assert.match(html, /\/api\/auth\/login/);
  assert.match(html, /\/api\/nyonya\/staff\/admin\/branches/);
  assert.match(html, /\/api\/control\/team\/employees/);
  assert.match(html, /No branch, employee or assignment has been created automatically/);
  assert.match(html, /temporary password/i);
});


test("NYONYA Academy page exists, closes correctly and links to the live restaurant workspaces", () => {
  const html = readFileSync(new URL("./public/nyonya/academy/index.html", import.meta.url), "utf8");
  assert.match(html, /<title>NYONYA Academy/);
  assert.match(html, /\/nyonya\/restaurant\/tablet\//);
  assert.match(html, /\/nyonya\/restaurant\/admin\//);
  assert.match(html, /\/nyonya\/restaurant\/management\//);
  assert.match(html, /LMS database persistence are not implemented/);
  assert.match(html, /<\/body>\s*<\/html>\s*$/i);
  const scripts = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)]
    .map((match) => match[1]).filter((script) => script.trim());
  assert.equal(scripts.length, 1);
  assert.doesNotThrow(() => new vm.Script(scripts[0], { filename: "nyonya-academy-inline" }));
});


test("NYONYA Staff Tablet, Management Center and Academy share one photographic corporate masthead", () => {
  const pages = [
    "./public/nyonya/restaurant/tablet/index.html",
    "./public/nyonya/restaurant/management/index.html",
    "./public/nyonya/academy/index.html"
  ];
  for (const relativePath of pages) {
    const html = readFileSync(new URL(relativePath, import.meta.url), "utf8");
    assert.match(html, /class="nyonya-header"/, relativePath + " must use the shared masthead");
    assert.match(html, /peranakan-courtyard\.avif/, relativePath + " must show the shared restaurant photograph");
    assert.match(html, /class="nh-mark">N<\/span>/, relativePath + " must show the NYONYA mark");
    assert.match(html, /PERANAKAN RESTAURANT · MELAKA/, relativePath + " must use the standard brand descriptor");
    assert.match(html, /class="nh-section"/, relativePath + " must identify its workspace");
    assert.match(html, /class="nh-button"/, relativePath + " must use consistent navigation controls");
    const scripts = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)]
      .map((match) => match[1]).filter((script) => script.trim());
    for (const [index, script] of scripts.entries()) {
      assert.doesNotThrow(() => new vm.Script(script, { filename: relativePath + "#" + index }));
    }
  }
});
