import crypto from "node:crypto";

const asyncRoute = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const clean = (value, max = 160) => typeof value === "string" ? value.trim().slice(0, max) : "";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const STATUSES = new Set(["DEVELOPMENT", "PRE_PRODUCTION", "PRODUCTION", "POST_PRODUCTION", "DELIVERY", "ARCHIVED"]);

function normalizeProductionData(value) {
  if (value === undefined) return {};
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  try {
    const encoded = JSON.stringify(value);
    if (Buffer.byteLength(encoded, "utf8") > 220_000) return null;
    return JSON.parse(encoded);
  } catch {
    return null;
  }
}

async function inTransaction(pool, operation) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await operation(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    try { await client.query("ROLLBACK"); } catch {}
    throw error;
  } finally {
    client.release();
  }
}

function publicProject(row) {
  return {
    id: row.id,
    title: row.title,
    format: row.format,
    status: row.status,
    productionData: row.production_data,
    version: Number(row.version),
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

export function createMagolamaqProjectsRouter({ express, pool, requireAdmin }) {
  if (!express?.Router || !pool?.query || typeof pool?.connect !== "function" || typeof requireAdmin !== "function") {
    throw new TypeError("MAGOLAMAQ Project Core requires Express, PostgreSQL and the TRAMPILLERA admin session.");
  }

  const router = express.Router();
  router.use(requireAdmin);
  router.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    res.set("X-Content-Type-Options", "nosniff");
    next();
  });

  router.get("/status", asyncRoute(async (_req, res) => {
    await pool.query("SELECT 1");
    res.json({
      status: "AVAILABLE",
      persistence: "POSTGRESQL",
      authentication: "ADMIN_SESSION",
      projectCore: "v0.3.1",
      aiExecution: "NOT_CONNECTED",
      mediaStorage: "NOT_CONNECTED"
    });
  }));

  router.get("/projects", asyncRoute(async (_req, res) => {
    const result = await pool.query(
      "SELECT id,title,format,status,version,created_at,updated_at FROM magolamaq_projects ORDER BY updated_at DESC LIMIT 100"
    );
    res.json({ items: result.rows.map(row => ({
      id: row.id, title: row.title, format: row.format, status: row.status,
      version: Number(row.version), createdAt: row.created_at, updatedAt: row.updated_at
    })) });
  }));

  router.post("/projects", asyncRoute(async (req, res) => {
    const title = clean(req.body?.title, 160);
    const format = clean(req.body?.format, 80) || "Feature Film";
    const status = clean(req.body?.status, 32).toUpperCase() || "DEVELOPMENT";
    const productionData = normalizeProductionData(req.body?.productionData);
    if (!title || !format || !STATUSES.has(status) || productionData === null) {
      return res.status(400).json({ error: "Project title, format, status or production data is invalid." });
    }

    const id = crypto.randomUUID();
    const actor = clean(req.session?.actor, 80) || "admin";
    const row = await inTransaction(pool, async (client) => {
      const result = await client.query(
        `INSERT INTO magolamaq_projects(id,title,format,status,production_data,created_by)
         VALUES($1,$2,$3,$4,$5::jsonb,$6)
         RETURNING id,title,format,status,production_data,version,created_at,updated_at`,
        [id, title, format, status, JSON.stringify(productionData), actor]
      );
      await client.query(
        "INSERT INTO audit_events(action,entity_type,entity_key,details,actor) VALUES($1,$2,$3,$4,$5)",
        ["MAGOLAMAQ_PROJECT_CREATED", "magolamaq_project", id, "title=" + title, actor]
      );
      return result.rows[0];
    });
    res.status(201).json({ item: publicProject(row) });
  }));

  router.get("/projects/:id", asyncRoute(async (req, res) => {
    if (!UUID.test(req.params.id)) return res.sendStatus(404);
    const result = await pool.query(
      "SELECT id,title,format,status,production_data,version,created_at,updated_at FROM magolamaq_projects WHERE id=$1",
      [req.params.id]
    );
    if (!result.rowCount) return res.sendStatus(404);
    res.json({ item: publicProject(result.rows[0]) });
  }));

  router.patch("/projects/:id", asyncRoute(async (req, res) => {
    if (!UUID.test(req.params.id)) return res.sendStatus(404);
    const expectedVersion = Number(req.body?.expectedVersion);
    if (!Number.isSafeInteger(expectedVersion) || expectedVersion < 1) {
      return res.status(400).json({ error: "A valid expectedVersion is required for safe project updates." });
    }

    const title = req.body?.title === undefined ? undefined : clean(req.body.title, 160);
    const format = req.body?.format === undefined ? undefined : clean(req.body.format, 80);
    const status = req.body?.status === undefined ? undefined : clean(req.body.status, 32).toUpperCase();
    const productionData = req.body?.productionData === undefined ? undefined : normalizeProductionData(req.body.productionData);
    if ((title !== undefined && !title) || (format !== undefined && !format) ||
        (status !== undefined && !STATUSES.has(status)) ||
        (req.body?.productionData !== undefined && productionData === null) ||
        (title === undefined && format === undefined && status === undefined && productionData === undefined)) {
      return res.status(400).json({ error: "No valid project changes were supplied." });
    }

    const actor = clean(req.session?.actor, 80) || "admin";
    const updated = await inTransaction(pool, async (client) => {
      const result = await client.query(
        `UPDATE magolamaq_projects SET
           title=COALESCE($3,title),
           format=COALESCE($4,format),
           status=COALESCE($5,status),
           production_data=COALESCE($6::jsonb,production_data),
           version=version+1,
           updated_at=NOW()
         WHERE id=$1 AND version=$2
         RETURNING id,title,format,status,production_data,version,created_at,updated_at`,
        [req.params.id, expectedVersion, title ?? null, format ?? null, status ?? null,
         productionData === undefined ? null : JSON.stringify(productionData)]
      );
      if (!result.rowCount) return null;
      await client.query(
        "INSERT INTO audit_events(action,entity_type,entity_key,details,actor) VALUES($1,$2,$3,$4,$5)",
        ["MAGOLAMAQ_PROJECT_UPDATED", "magolamaq_project", req.params.id,
         "version=" + result.rows[0].version, actor]
      );
      return result.rows[0];
    });

    if (!updated) {
      const current = await pool.query("SELECT version FROM magolamaq_projects WHERE id=$1", [req.params.id]);
      if (!current.rowCount) return res.sendStatus(404);
      return res.status(409).json({
        error: "Project changed in another session. Reload before saving.",
        currentVersion: Number(current.rows[0].version)
      });
    }

    res.json({ item: publicProject(updated) });
  }));

  return router;
}
