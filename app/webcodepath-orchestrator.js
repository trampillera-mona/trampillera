const clean = (value, max = 500) => typeof value === "string" ? value.trim().slice(0, max) : "";

export function createWebCodePathOrchestratorRouter(express, pool, requireAdmin) {
  const router = express.Router();
  const admin = (req, res, next) => requireAdmin(req, res, next);

  router.get("/overview", admin, async (_req, res, next) => {
    try {
      const [videos, cycles, tasks, artifacts, skills] = await Promise.all([
        pool.query("SELECT COUNT(*)::int AS total FROM webcodepath_video_catalog WHERE active=TRUE"),
        pool.query("SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE status='PLANNED')::int AS planned FROM webcodepath_learning_cycles"),
        pool.query("SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE status='WAITING_FOR_WORKER')::int AS waiting, COUNT(*) FILTER (WHERE status='NEEDS_REVIEW')::int AS review FROM webcodepath_learning_tasks"),
        pool.query("SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE review_status='NEEDS_REVIEW')::int AS review, COUNT(*) FILTER (WHERE review_status='PUBLISHED')::int AS published FROM webcodepath_learning_artifacts"),
        pool.query("SELECT COUNT(*)::int AS total FROM webcodepath_skill_catalog WHERE status='ACTIVE'")
      ]);
      res.set("Cache-Control", "no-store");
      res.json({
        status: "FOUNDATION_READY",
        orchestrator: "JARVISER_WEBCodePath_ORCHESTRATOR",
        worker: { enabled: false, status: "DISABLED", reason: "A separately reviewed worker and provider execution policy are required before autonomous processing." },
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
