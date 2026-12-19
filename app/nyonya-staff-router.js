const ROLE_STATION = Object.freeze({
  HOST: "HOST",
  WAITER: "SERVICE",
  KITCHEN: "KITCHEN",
  BAR: "BAR",
  EXPO: "PASS",
  RUNNER: "RUNNER",
  SHIFT_MANAGER: "MANAGER"
});

const ROLE_PERMISSIONS = Object.freeze({
  HOST: ["HOST_QUEUE_READ", "FLOOR_READ", "RESERVATIONS_READ"],
  WAITER: ["SECTION_READ", "ORDER_CREATE", "ORDER_READ", "SERVICE_CALL_CREATE"],
  KITCHEN: ["KITCHEN_QUEUE_READ", "TICKET_UPDATE", "ALLERGEN_ESCALATE"],
  BAR: ["BAR_QUEUE_READ", "TICKET_UPDATE", "ITEM_UNAVAILABLE_REPORT"],
  EXPO: ["PASS_QUEUE_READ", "ORDER_ACCURACY_CHECK", "HANDOFF_CONFIRM"],
  RUNNER: ["DELIVERY_QUEUE_READ", "DELIVERY_CONFIRM"],
  SHIFT_MANAGER: ["SHIFT_OVERVIEW_READ", "EXCEPTION_REVIEW", "TEAM_ASSIGNMENTS_READ"]
});

const clean = (value, max = 160) =>
  typeof value === "string" ? value.trim().slice(0, max) : "";
const validId = (value) => /^[1-9][0-9]{0,18}$/.test(String(value ?? ""));
const asyncRoute = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);

function validTimezone(value) {
  try {
    new Intl.DateTimeFormat("en", { timeZone: value }).format(new Date());
    return true;
  } catch {
    return false;
  }
}

async function withTransaction(pool, work) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

async function writeAudit(db, { actorType, actorKey, branchId = null, stationId = null, action, details = {} }) {
  await db.query(
    `INSERT INTO nyonya_staff_audit
      (actor_type, actor_key, branch_id, station_id, action, details)
     VALUES ($1,$2,$3,$4,$5,$6::jsonb)`,
    [actorType, String(actorKey), branchId, stationId, action, JSON.stringify(details)]
  );
}

async function resolveActiveAssignment(pool, employeeId, assignmentId) {
  const result = await pool.query(
    `SELECT a.id, a.employee_id, a.branch_id, a.station_id, a.role_key,
            b.branch_key, b.name AS branch_name, b.country_code, b.timezone, b.currency,
            s.station_key, s.display_name AS station_name
       FROM nyonya_staff_assignments a
       JOIN nyonya_branches b ON b.id=a.branch_id AND b.status='ACTIVE'
       JOIN nyonya_stations s ON s.id=a.station_id AND s.branch_id=a.branch_id AND s.status='ACTIVE'
       JOIN employees e ON e.id=a.employee_id AND e.active=TRUE
      WHERE a.id=$1 AND a.employee_id=$2 AND a.status='ACTIVE'
        AND a.valid_from<=CURRENT_DATE
        AND (a.valid_until IS NULL OR a.valid_until>=CURRENT_DATE)`,
    [assignmentId, employeeId]
  );
  return result.rows[0] || null;
}

export function createNyonyaStaffRouter({ express, pool, requireEmployee, requireAdmin }) {
  if (!express?.Router || !pool?.query || !requireEmployee || !requireAdmin) {
    throw new TypeError("NYONYA staff router requires Express, PostgreSQL and employee/admin guards.");
  }

  const router = express.Router();

  router.get("/context", requireEmployee, asyncRoute(async (req, res) => {
    const employeeId = String(req.session.employeeId);
    const [employee, assignments] = await Promise.all([
      pool.query(
        "SELECT id,display_name,department,job_title FROM employees WHERE id=$1 AND active=TRUE",
        [employeeId]
      ),
      pool.query(
        `SELECT a.id, a.role_key, a.valid_from, a.valid_until,
                b.id AS branch_id, b.branch_key, b.name AS branch_name,
                b.country_code, b.timezone, b.currency,
                s.id AS station_id, s.station_key, s.display_name AS station_name
           FROM nyonya_staff_assignments a
           JOIN nyonya_branches b ON b.id=a.branch_id AND b.status='ACTIVE'
           JOIN nyonya_stations s ON s.id=a.station_id AND s.branch_id=a.branch_id AND s.status='ACTIVE'
          WHERE a.employee_id=$1 AND a.status='ACTIVE'
            AND a.valid_from<=CURRENT_DATE
            AND (a.valid_until IS NULL OR a.valid_until>=CURRENT_DATE)
          ORDER BY b.name,s.display_name,a.role_key`,
        [employeeId]
      )
    ]);

    if (!employee.rowCount) {
      req.session = null;
      return res.status(401).json({ error: "Employee account is unavailable. Sign in again." });
    }

    res.set("Cache-Control", "no-store");
    res.json({
      employee: {
        id: String(employee.rows[0].id),
        name: employee.rows[0].display_name,
        department: employee.rows[0].department,
        jobTitle: employee.rows[0].job_title
      },
      assignments: assignments.rows.map((row) => ({
        id: String(row.id),
        roleKey: row.role_key,
        validFrom: row.valid_from,
        validUntil: row.valid_until,
        branch: {
          id: String(row.branch_id),
          key: row.branch_key,
          name: row.branch_name,
          countryCode: row.country_code,
          timezone: row.timezone,
          currency: row.currency
        },
        station: {
          id: String(row.station_id),
          key: row.station_key,
          name: row.station_name
        }
      })),
      selectedAssignmentId: req.session.nyonyaStaff?.assignmentId || null
    });
  }));

  router.post("/station/select", requireEmployee, asyncRoute(async (req, res) => {
    const assignmentId = clean(String(req.body?.assignmentId ?? ""), 19);
    if (!validId(assignmentId)) {
      return res.status(400).json({ error: "A valid station assignment is required." });
    }

    const assignment = await withTransaction(pool, async (client) => {
      const active = await resolveActiveAssignment(client, req.session.employeeId, assignmentId);
      if (!active) return null;
      await writeAudit(client, {
        actorType: "EMPLOYEE",
        actorKey: req.session.employeeId,
        branchId: active.branch_id,
        stationId: active.station_id,
        action: "STAFF_STATION_SELECTED",
        details: { roleKey: active.role_key }
      });
      return active;
    });
    if (!assignment) {
      return res.status(403).json({ error: "This branch/station assignment is not active for your account." });
    }

    req.session.nyonyaStaff = {
      assignmentId: String(assignment.id),
      branchId: String(assignment.branch_id),
      stationId: String(assignment.station_id),
      roleKey: assignment.role_key,
      selectedAt: Date.now()
    };

    res.set("Cache-Control", "no-store");
    res.json({
      selected: true,
      assignment: {
        id: String(assignment.id),
        roleKey: assignment.role_key,
        permissions: ROLE_PERMISSIONS[assignment.role_key],
        branch: {
          id: String(assignment.branch_id),
          key: assignment.branch_key,
          name: assignment.branch_name,
          countryCode: assignment.country_code,
          timezone: assignment.timezone,
          currency: assignment.currency
        },
        station: {
          id: String(assignment.station_id),
          key: assignment.station_key,
          name: assignment.station_name
        }
      },
      workspaceStatus: "FOUNDATION_ONLY"
    });
  }));

  router.get("/station/current", requireEmployee, asyncRoute(async (req, res) => {
    const selected = req.session.nyonyaStaff;
    if (!selected?.assignmentId) return res.json({ selected: false });

    const assignment = await resolveActiveAssignment(pool, req.session.employeeId, selected.assignmentId);
    if (!assignment) {
      delete req.session.nyonyaStaff;
      return res.status(409).json({ selected: false, error: "Your station assignment is no longer active. Choose an available station." });
    }

    res.set("Cache-Control", "no-store");
    res.json({
      selected: true,
      assignment: {
        id: String(assignment.id),
        roleKey: assignment.role_key,
        permissions: ROLE_PERMISSIONS[assignment.role_key],
        branch: { id: String(assignment.branch_id), key: assignment.branch_key, name: assignment.branch_name },
        station: { id: String(assignment.station_id), key: assignment.station_key, name: assignment.station_name }
      },
      workspaceStatus: "FOUNDATION_ONLY"
    });
  }));

  router.post("/station/clear", requireEmployee, asyncRoute(async (req, res) => {
    const selected = req.session.nyonyaStaff;
    if (selected?.assignmentId) {
      await withTransaction(pool, async (client) => {
        const assignment = await resolveActiveAssignment(client, req.session.employeeId, selected.assignmentId);
        await writeAudit(client, {
          actorType: "EMPLOYEE",
          actorKey: req.session.employeeId,
          branchId: assignment?.branch_id ?? selected.branchId ?? null,
          stationId: assignment?.station_id ?? selected.stationId ?? null,
          action: "STAFF_STATION_CLEARED",
          details: {}
        });
      });
    }
    delete req.session.nyonyaStaff;
    res.json({ cleared: true });
  }));

  router.get("/admin/employees", requireAdmin, asyncRoute(async (req, res) => {
    const query = clean(req.query?.q, 120);
    if (query.length < 2) return res.status(400).json({ error: "Provide at least two characters of an employee name or email." });
    const result = await pool.query(
      "SELECT id,email,display_name,department,job_title FROM employees WHERE active=TRUE AND (email ILIKE $1 OR display_name ILIKE $1) ORDER BY display_name LIMIT 30",
      ["%" + query + "%"]
    );
    res.set("Cache-Control", "no-store");
    res.json({ items: result.rows.map((row) => ({ ...row, id: String(row.id) })) });
  }));
  // Bootstrap/configuration endpoints are restricted to the existing platform administrator.
  // Branch-scoped manager permissions will be introduced separately; employee UI cannot call these.
  router.get("/admin/branches", requireAdmin, asyncRoute(async (_req, res) => {
    const result = await pool.query(
      `SELECT b.id,b.branch_key,b.name,b.country_code,b.timezone,b.currency,b.status,
              COUNT(s.id)::int AS station_count
         FROM nyonya_branches b LEFT JOIN nyonya_stations s ON s.branch_id=b.id
        GROUP BY b.id ORDER BY b.name`
    );
    res.json({ items: result.rows.map((row) => ({ ...row, id: String(row.id) })) });
  }));

  router.post("/admin/branches", requireAdmin, asyncRoute(async (req, res) => {
    const branchKey = clean(req.body?.branchKey, 80).toLowerCase();
    const name = clean(req.body?.name, 160);
    const countryCode = clean(req.body?.countryCode, 2).toUpperCase();
    const timezone = clean(req.body?.timezone, 80);
    const currency = clean(req.body?.currency, 3).toUpperCase();
    if (!/^[a-z0-9][a-z0-9._-]{1,79}$/.test(branchKey) || !name ||
        !/^[A-Z]{2}$/.test(countryCode) || !validTimezone(timezone) || !/^[A-Z]{3}$/.test(currency)) {
      return res.status(400).json({ error: "Provide a valid branch key, name, ISO country code, IANA timezone and ISO currency code." });
    }
    const branch = await withTransaction(pool, async (client) => {
      const result = await client.query(
        `INSERT INTO nyonya_branches(branch_key,name,country_code,timezone,currency)
         VALUES($1,$2,$3,$4,$5) RETURNING id,branch_key,name,country_code,timezone,currency,status`,
        [branchKey, name, countryCode, timezone, currency]
      );
      const created = result.rows[0];
      await writeAudit(client, {
        actorType: "ADMIN", actorKey: req.session.actor || "admin",
        branchId: created.id, action: "BRANCH_CREATED",
        details: { branchKey, name, countryCode, timezone, currency }
      });
      return created;
    });
    res.status(201).json({ branch: { ...branch, id: String(branch.id) } });
  }));

  router.post("/admin/branches/:branchId/activate", requireAdmin, asyncRoute(async (req, res) => {
    if (!validId(req.params.branchId)) return res.status(400).json({ error: "Invalid branch id." });
    const branch = await withTransaction(pool, async (client) => {
      const result = await client.query(
        "UPDATE nyonya_branches SET status='ACTIVE',updated_at=NOW() WHERE id=$1 AND status IN ('DRAFT','INACTIVE') AND EXISTS (SELECT 1 FROM nyonya_stations s WHERE s.branch_id=nyonya_branches.id AND s.status='ACTIVE') RETURNING id,branch_key,name,status",
        [req.params.branchId]
      );
      if (!result.rowCount) return null;
      await writeAudit(client, {
        actorType: "ADMIN", actorKey: req.session.actor || "admin",
        branchId: result.rows[0].id, action: "BRANCH_ACTIVATED", details: {}
      });
      return result.rows[0];
    });
    if (!branch) return res.status(404).json({ error: "Branch not found, has no active station, or is already active." });
    res.json({ branch: { ...branch, id: String(branch.id) } });
  }));

  router.get("/admin/branches/:branchId/stations", requireAdmin, asyncRoute(async (req, res) => {
    if (!validId(req.params.branchId)) return res.status(400).json({ error: "Invalid branch id." });
    const result = await pool.query(
      "SELECT id,branch_id,station_key,display_name,status FROM nyonya_stations WHERE branch_id=$1 ORDER BY display_name",
      [req.params.branchId]
    );
    res.set("Cache-Control", "no-store");
    res.json({ items: result.rows.map((row) => ({ ...row, id: String(row.id), branchId: String(row.branch_id) })) });
  }));

  router.post("/admin/branches/:branchId/stations", requireAdmin, asyncRoute(async (req, res) => {
    if (!validId(req.params.branchId)) return res.status(400).json({ error: "Invalid branch id." });
    const stationKey = clean(req.body?.stationKey, 20).toUpperCase();
    const displayName = clean(req.body?.displayName, 100);
    const allowed = ["HOST","SERVICE","KITCHEN","BAR","PASS","RUNNER","MANAGER"];
    if (!allowed.includes(stationKey) || !displayName) {
      return res.status(400).json({ error: "Choose a supported station key and display name." });
    }
    const station = await withTransaction(pool, async (client) => {
      const result = await client.query(
        `INSERT INTO nyonya_stations(branch_id,station_key,display_name)
         SELECT id,$2,$3 FROM nyonya_branches WHERE id=$1
         RETURNING id,branch_id,station_key,display_name,status`,
        [req.params.branchId, stationKey, displayName]
      );
      if (!result.rowCount) return null;
      const created = result.rows[0];
      await writeAudit(client, {
        actorType: "ADMIN", actorKey: req.session.actor || "admin",
        branchId: created.branch_id, stationId: created.id, action: "STATION_CREATED",
        details: { stationKey, displayName }
      });
      return created;
    });
    if (!station) return res.status(404).json({ error: "Branch not found." });
    res.status(201).json({ station: { ...station, id: String(station.id), branchId: String(station.branch_id) } });
  }));

  router.post("/admin/assignments", requireAdmin, asyncRoute(async (req, res) => {
    const employeeId = clean(String(req.body?.employeeId ?? ""), 19);
    const branchId = clean(String(req.body?.branchId ?? ""), 19);
    const stationId = clean(String(req.body?.stationId ?? ""), 19);
    const roleKey = clean(req.body?.roleKey, 24).toUpperCase();
    if (!validId(employeeId) || !validId(branchId) || !validId(stationId) || !ROLE_STATION[roleKey]) {
      return res.status(400).json({ error: "Provide valid employee, branch, station and role identifiers." });
    }

    const outcome = await withTransaction(pool, async (client) => {
      const check = await client.query(
        `SELECT e.id,s.id AS station_id,s.station_key,b.id AS branch_id,b.status AS branch_status,s.status AS station_status
           FROM employees e
           JOIN nyonya_branches b ON b.id=$2
           JOIN nyonya_stations s ON s.id=$3 AND s.branch_id=b.id
          WHERE e.id=$1 AND e.active=TRUE
          FOR UPDATE OF e,b,s`,
        [employeeId, branchId, stationId]
      );
      if (!check.rowCount) return { error: "Active employee, branch or station was not found.", status: 404 };
      const target = check.rows[0];
      if (target.branch_status !== "ACTIVE" || target.station_status !== "ACTIVE") {
        return { error: "Activate the branch and station before assigning staff.", status: 409 };
      }
      if (target.station_key !== ROLE_STATION[roleKey]) {
        return { error: `Role ${roleKey} must be assigned to the ${ROLE_STATION[roleKey]} station.`, status: 400 };
      }

      const result = await client.query(
        `INSERT INTO nyonya_staff_assignments(employee_id,branch_id,station_id,role_key,assigned_by)
         VALUES($1,$2,$3,$4,$5)
         ON CONFLICT(employee_id,branch_id,station_id,role_key)
         DO UPDATE SET status='ACTIVE',valid_from=CURRENT_DATE,valid_until=NULL,assigned_by=EXCLUDED.assigned_by,updated_at=NOW()
         RETURNING id,employee_id,branch_id,station_id,role_key,status,valid_from,valid_until`,
        [employeeId, branchId, stationId, roleKey, req.session.actor || "admin"]
      );
      const created = result.rows[0];
      await writeAudit(client, {
        actorType: "ADMIN", actorKey: req.session.actor || "admin",
        branchId, stationId, action: "STAFF_ASSIGNMENT_CREATED",
        details: { employeeId, assignmentId: String(created.id), roleKey }
      });
      return { assignment: created };
    });
    if (outcome.error) return res.status(outcome.status).json({ error: outcome.error });
    const assignment = outcome.assignment;
    res.status(201).json({ assignment: { ...assignment, id: String(assignment.id), employeeId: String(assignment.employee_id), branchId: String(assignment.branch_id), stationId: String(assignment.station_id) } });
  }));

  return router;
}
