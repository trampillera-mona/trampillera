import { createHash } from "node:crypto";
const clean = (value, max = 500) => typeof value === "string" ? value.trim().slice(0, max) : "";

export async function retrieveApprovedWebCodePathKnowledge(pool, query, limit = 5) {
  const search = clean(query, 500);
  const safeLimit = Math.max(1, Math.min(12, Number.isInteger(Number(limit)) ? Number(limit) : 5));
  const result = await pool.query(
    "SELECT artifact_id,artifact_type,title,content,source_refs,provenance,review_status,version,updated_at " +
    "FROM webcodepath_learning_artifacts " +
    "WHERE review_status IN ('APPROVED','PUBLISHED') " +
    "AND ($1='' OR to_tsvector('simple',title||' '||content::text) @@ plainto_tsquery('simple',$1)) " +
    "ORDER BY CASE WHEN $1='' THEN 0 ELSE ts_rank(to_tsvector('simple',title||' '||content::text),plainto_tsquery('simple',$1)) END DESC,updated_at DESC LIMIT $2",
    [search, safeLimit]
  );
  return result.rows;
}

export function createWebCodePathOrchestratorRouter(express, pool, requireAdmin) {
  const router = express.Router();
  const admin = (req, res, next) => requireAdmin(req, res, next);

  router.get("/overview", admin, async (_req, res, next) => {
    try {
      const [videos, cycles, tasks, artifacts, skills, worker] = await Promise.all([
        pool.query("SELECT COUNT(*)::int AS total FROM webcodepath_video_catalog WHERE active=TRUE"),
        pool.query("SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE status='PLANNED')::int AS planned FROM webcodepath_learning_cycles"),
        pool.query("SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE status='WAITING_FOR_WORKER')::int AS waiting, COUNT(*) FILTER (WHERE status='NEEDS_REVIEW')::int AS review FROM webcodepath_learning_tasks"),
        pool.query("SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE review_status='NEEDS_REVIEW')::int AS review, COUNT(*) FILTER (WHERE review_status='PUBLISHED')::int AS published FROM webcodepath_learning_artifacts"),
        pool.query("SELECT COUNT(*)::int AS total FROM webcodepath_skill_catalog WHERE status='ACTIVE'"),
        pool.query("SELECT state,provider,model,last_seen FROM webcodepath_worker_heartbeats WHERE worker_key='webcodepath-learning-worker' AND last_seen > NOW() - INTERVAL '2 minutes' ORDER BY last_seen DESC LIMIT 1")
      ]);
      res.set("Cache-Control", "no-store");
      res.json({
        status: "FOUNDATION_READY",
        orchestrator: "JARVISER_WEBCodePath_ORCHESTRATOR",
        worker: worker.rows[0] ? { enabled: worker.rows[0].state === "RUNNING", status: worker.rows[0].state, ...worker.rows[0] } : { enabled: false, status: "NOT_DEPLOYED", reason: "No live worker heartbeat has been received in the last two minutes." },
        learning: { mode: "EVIDENCE_DRIVEN_CONTINUOUS_IMPROVEMENT", automaticCandidateDrafting: "PLANNED", automaticProductionPromotion: false, humanApprovalRequired: true },
        videos: videos.rows[0], cycles: cycles.rows[0], tasks: tasks.rows[0], artifacts: artifacts.rows[0], skills: skills.rows[0]
      });
    } catch (error) { next(error); }
  });

  router.get("/cycles", admin, async (_req, res, next) => {
    try {
      const result = await pool.query("SELECT c.cycle_id,c.title,c.status,c.worker_status,c.planned_task_count,c.scope,c.created_by,c.created_at, COUNT(t.task_id)::int AS task_count, COUNT(t.task_id) FILTER (WHERE t.status='WAITING_FOR_WORKER')::int AS waiting_tasks FROM webcodepath_learning_cycles c LEFT JOIN webcodepath_learning_tasks t ON t.cycle_id=c.cycle_id GROUP BY c.cycle_id ORDER BY c.created_at DESC LIMIT 20");
      res.set("Cache-Control", "no-store");
      res.json({ items: result.rows });
    } catch (error) { next(error); }
  });

  router.post("/cycles", admin, async (req, res, next) => {
    const title = clean(req.body?.title, 180);
    const categories = Array.isArray(req.body?.categories)
      ? [...new Set(req.body.categories.filter(value => ["programming","web","webcoder","ai","data","devops","product"].includes(value)))]
      : [];
    if (!title) return res.status(400).json({ error: "cycle_title_required" });
    if (req.body?.categories !== undefined && (!Array.isArray(req.body.categories) || categories.length !== req.body.categories.length)) {
      return res.status(400).json({ error: "cycle_categories_invalid" });
    }
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const values = [];
      const where = ["v.active=TRUE", "s.source_status='ACTIVE'", "s.rights_status='APPROVED'", "c.connector_status='ACTIVE'"];
      if (categories.length) {
        values.push(categories);
        where.push("v.category=ANY($" + values.length + "::text[])");
      }
      const sources = await client.query("SELECT v.video_id,v.title,v.category,v.video_url,v.source_id FROM webcodepath_video_catalog v JOIN jarviser_sources s ON s.id=v.source_id JOIN jarviser_source_connectors c ON c.source_id=s.id AND c.connector_key=s.source_key||'-oembed' WHERE " + where.join(" AND ") + " ORDER BY v.category,v.title LIMIT 100", values);
      const scope = { categories, sourceCount: sources.rowCount, sourcePolicy: "ACTIVE_CONNECTOR_AND_APPROVED_RIGHTS_ONLY", processing: "PLANNED_NOT_EXECUTED" };
      const cycle = await client.query("INSERT INTO webcodepath_learning_cycles(title,status,scope,worker_status,planned_task_count,created_by) VALUES($1,'PLANNED',$2::jsonb,'DISABLED',$3,'admin') RETURNING *", [title, JSON.stringify(scope), sources.rowCount]);
      for (const source of sources.rows) {
        const taskPayload = {
          title: source.title,
          category: source.category,
          plannedSteps: ["verify_source_rights","retrieve_authorized_transcript_or_captions","extract_learning_objectives","draft_lesson_and_practice","evaluate_and_request_human_review"]
        };
        const sourceRefs = [{ type: "video", url: source.video_url, sourceId: source.source_id }];
        await client.query("INSERT INTO webcodepath_learning_tasks(cycle_id,video_id,task_type,status,task_payload,source_refs) VALUES($1,$2,'SOURCE_QUALIFICATION','WAITING_FOR_WORKER',$3::jsonb,$4::jsonb)", [cycle.rows[0].cycle_id, source.video_id, JSON.stringify(taskPayload), JSON.stringify(sourceRefs)]);
      }
      await client.query("COMMIT");
      res.status(201).json({ cycle: cycle.rows[0], plannedTasks: sources.rowCount, executed: false, workerStatus: "DISABLED" });
    } catch (error) {
      await client.query("ROLLBACK");
      next(error);
    } finally { client.release(); }
  });


  router.get("/tasks", admin, async (req, res, next) => {
    try {
      const cycleId = clean(req.query.cycleId, 64);
      if (!/^[0-9a-f-]{36}$/i.test(cycleId)) return res.status(400).json({ error: "cycle_id_invalid" });
      const result = await pool.query(
        "SELECT t.task_id,t.task_type,t.status,t.video_id,t.attempt_count,t.last_error,v.title AS video_title,EXISTS(SELECT 1 FROM webcodepath_learning_materials m WHERE m.task_id=t.task_id) AS has_material FROM webcodepath_learning_tasks t LEFT JOIN webcodepath_video_catalog v ON v.video_id=t.video_id WHERE t.cycle_id=$1 ORDER BY t.created_at",
        [cycleId]
      );
      res.set("Cache-Control", "no-store");
      res.json({ items: result.rows });
    } catch (error) { next(error); }
  });

  router.post("/tasks/:taskId/material", admin, async (req, res, next) => {
    const taskId = clean(req.params.taskId, 64);
    const materialText = typeof req.body?.materialText === "string" ? req.body.materialText.trim() : "";
    const rightsBasis = clean(req.body?.rightsBasis, 40);
    const attestation = clean(req.body?.attestation, 2000);
    const allowedBases = new Set(["USER_OWNED","CREATOR_PROVIDED","OPEN_LICENSE","PLATFORM_AUTHORIZED"]);
    if (!/^[0-9a-f-]{36}$/i.test(taskId)) return res.status(400).json({ error: "task_id_invalid" });
    if (materialText.length < 100 || materialText.length > 50000) return res.status(400).json({ error: "material_text_length_invalid" });
    if (!allowedBases.has(rightsBasis) || attestation.length < 20) return res.status(400).json({ error: "rights_attestation_required" });
    try {
      const task = await pool.query(
        "SELECT t.task_id,t.cycle_id,t.video_id,t.task_type,t.status,v.video_url,v.source_id,s.source_status,s.rights_status,sc.connector_status " +
        "FROM webcodepath_learning_tasks t JOIN webcodepath_video_catalog v ON v.video_id=t.video_id " +
        "JOIN jarviser_sources s ON s.id=v.source_id " +
        "JOIN jarviser_source_connectors sc ON sc.source_id=s.id AND sc.connector_key=s.source_key||'-oembed' " +
        "WHERE t.task_id=$1 LIMIT 1",
        [taskId]
      );
      if (!task.rowCount) return res.status(404).json({ error: "learning_task_not_found" });
      const row = task.rows[0];
      if (row.source_status !== "ACTIVE" || row.rights_status !== "APPROVED" || row.connector_status !== "ACTIVE") {
        return res.status(409).json({ error: "source_not_eligible_for_learning" });
      }
      if (row.task_type !== "SOURCE_QUALIFICATION" || row.status !== "WAITING_FOR_WORKER") {
        return res.status(409).json({ error: "task_not_accepting_material" });
      }
      const digest = createHash("sha256").update(materialText, "utf8").digest("hex");
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        await client.query(
          "INSERT INTO webcodepath_learning_materials(task_id,material_text,rights_basis,rights_attestation,source_url,content_sha256,submitted_by) VALUES($1,$2,$3,$4,$5,$6,'admin')",
          [taskId, materialText, rightsBasis, attestation, row.video_url, digest]
        );
        await client.query(
          "UPDATE webcodepath_learning_tasks SET task_type='LESSON_OUTLINE',status='WAITING_FOR_WORKER',task_payload=task_payload||jsonb_build_object('materialProvided',true,'rightsBasis',$2::text),updated_at=NOW() WHERE task_id=$1",
          [taskId, rightsBasis]
        );
        await client.query("COMMIT");
      } catch (error) { await client.query("ROLLBACK"); throw error; }
      finally { client.release(); }
      res.status(201).json({ accepted: true, taskId, materialSha256: digest, rightsBasis, execution: "WAITING_FOR_CYCLE_ENABLE_AND_WORKER" });
    } catch (error) { next(error); }
  });

  router.post("/cycles/:cycleId/enable", admin, async (req, res, next) => {
    const cycleId = clean(req.params.cycleId, 64);
    if (!/^[0-9a-f-]{36}$/i.test(cycleId)) return res.status(400).json({ error: "cycle_id_invalid" });
    try {
      const result = await pool.query("UPDATE webcodepath_learning_cycles SET worker_status='ENABLED',status=CASE WHEN status='PLANNED' THEN 'RUNNING' ELSE status END,updated_at=NOW() WHERE cycle_id=$1 RETURNING cycle_id,title,status,worker_status", [cycleId]);
      if (!result.rowCount) return res.status(404).json({ error: "learning_cycle_not_found" });
      res.json({ cycle: result.rows[0], note: "The cycle is eligible for processing when the dedicated worker is online." });
    } catch (error) { next(error); }
  });

  router.post("/cycles/:cycleId/pause", admin, async (req, res, next) => {
    const cycleId = clean(req.params.cycleId, 64);
    if (!/^[0-9a-f-]{36}$/i.test(cycleId)) return res.status(400).json({ error: "cycle_id_invalid" });
    try {
      const result = await pool.query("UPDATE webcodepath_learning_cycles SET worker_status='PAUSED',updated_at=NOW() WHERE cycle_id=$1 RETURNING cycle_id,title,status,worker_status", [cycleId]);
      if (!result.rowCount) return res.status(404).json({ error: "learning_cycle_not_found" });
      res.json({ cycle: result.rows[0] });
    } catch (error) { next(error); }
  });

  router.get("/knowledge", admin, async (req, res, next) => {
    try {
      const items = await retrieveApprovedWebCodePathKnowledge(pool, req.query.q, req.query.limit);
      res.set("Cache-Control", "no-store");
      res.json({ items, policy: "APPROVED_OR_PUBLISHED_ONLY" });
    } catch (error) { next(error); }
  });

  router.get("/artifacts", admin, async (req, res, next) => {
    try {
      const status = clean(req.query.status, 30);
      const values = [];
      const where = [];
      if (["DRAFT","NEEDS_REVIEW","APPROVED","PUBLISHED","REJECTED"].includes(status)) {
        values.push(status);
        where.push("review_status=$1");
      }
      const result = await pool.query("SELECT artifact_id,artifact_type,title,review_status,version,source_refs,provenance,created_at,updated_at FROM webcodepath_learning_artifacts " + (where.length ? "WHERE " + where.join(" AND ") : "") + " ORDER BY created_at DESC LIMIT 50", values);
      res.set("Cache-Control", "no-store");
      res.json({ items: result.rows });
    } catch (error) { next(error); }
  });
  return router;
}
