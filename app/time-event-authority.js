const TIMER_DEFINITIONS = [
  { key: "utcua.ntp.refresh", ownerApp: "trampillera", intervalMs: 300000, enabled: true },
  { key: "utcch.ntp.refresh", ownerApp: "trampillera", intervalMs: 300000, enabled: true },
  { key: "newsroom.feed.sync", ownerApp: "newsroom", intervalMs: 1800000, enabled: Boolean(process.env.NEWSROOM_INGEST_TOKEN) && process.env.NEWSROOM_AUTO_SYNC !== "false" },
  { key: "webcodepath.feed.sync", ownerApp: "webcodepath", intervalMs: 21600000, enabled: process.env.WEBCODEPATH_AUTO_SYNC !== "false" },
  { key: "time.authority.heartbeat", ownerApp: "trampillera", intervalMs: 60000, enabled: true }
];

export function createTimeEventAuthority({ pool, utcUaTime, instanceId = `pid-${process.pid}` }) {
  if (!pool || typeof pool.query !== "function") throw new TypeError("A PostgreSQL pool is required.");
  if (!utcUaTime || typeof utcUaTime.getStatus !== "function") throw new TypeError("UTC(UA) time service is required.");

  let heartbeatTimer = null;

  async function recordEvent(eventType, details = {}) {
    const evidence = details.evidence && typeof details.evidence === "object" ? details.evidence : {};
    const values = [
      String(eventType || "UNSPECIFIED").slice(0, 100),
      String(details.sourceApp || "trampillera").slice(0, 100),
      String(details.task || "").slice(0, 180),
      String(details.actor || "system").slice(0, 100),
      String(details.status || "INFO").slice(0, 32),
      String(details.result || "").slice(0, 2000),
      String(details.error || "").slice(0, 2000),
      JSON.stringify(evidence)
    ];
    const result = await pool.query(
      `INSERT INTO time_authority_events
       (event_type,source_app,task,actor,status,result,error,evidence)
       VALUES($1,$2,$3,$4,$5,$6,$7,$8::jsonb) RETURNING id,occurred_at`,
      values
    );
    return result.rows[0];
  }

  async function initialize() {
    for (const timer of TIMER_DEFINITIONS) {
      await pool.query(
        `INSERT INTO time_authority_timers(timer_key,owner_app,interval_ms,status)
         VALUES($1,$2,$3,$4)
         ON CONFLICT(timer_key) DO UPDATE SET
           owner_app=EXCLUDED.owner_app, interval_ms=EXCLUDED.interval_ms,
           status=EXCLUDED.status, updated_at=NOW()`,
        [timer.key, timer.ownerApp, timer.intervalMs, timer.enabled ? "ACTIVE" : "DISABLED"]
      );
    }
    await heartbeat("trampillera", "ONLINE", {
      instanceId, startedAt: new Date().toISOString(),
      timeAuthority: utcUaTime.getStatus().status
    });
    await recordEvent("TIME_AUTHORITY_INITIALIZED", {
      task: "startup", status: "OK",
      result: "Time and event authority initialized; timer definitions registered.",
      evidence: { timerCount: TIMER_DEFINITIONS.length, instanceId }
    });
  }

  async function heartbeat(appKey, status = "ONLINE", details = {}) {
    const safeStatus = ["ONLINE", "DEGRADED", "OFFLINE"].includes(status) ? status : "DEGRADED";
    await pool.query(
      `INSERT INTO time_authority_heartbeats(app_key,instance_id,status,last_seen_at,details)
       VALUES($1,$2,$3,NOW(),$4::jsonb)
       ON CONFLICT(app_key) DO UPDATE SET
         instance_id=EXCLUDED.instance_id,status=EXCLUDED.status,
         last_seen_at=NOW(),details=EXCLUDED.details`,
      [String(appKey).slice(0,100), instanceId, safeStatus, JSON.stringify(details || {})]
    );
  }

  async function markTimer(timerKey, phase, result = {}) {
    if (phase === "STARTED") {
      await pool.query(
        "UPDATE time_authority_timers SET last_started_at=NOW(),updated_at=NOW() WHERE timer_key=$1",
        [timerKey]
      );
      return;
    }
    await pool.query(
      "UPDATE time_authority_timers SET last_completed_at=NOW(),last_result=$2::jsonb,updated_at=NOW() WHERE timer_key=$1",
      [timerKey, JSON.stringify(result || {})]
    );
    await recordEvent("TIMER_RUN_COMPLETED", {
      sourceApp: timerKey.split(".")[0], task: timerKey, status: result.error ? "ERROR" : "OK",
      result: result.message || phase, error: result.error || "",
      evidence: { timerKey, completedAt: new Date().toISOString() }
    });
  }

  async function getStatus() {
    const [timers, heartbeats, eventCount] = await Promise.all([
      pool.query("SELECT timer_key,owner_app,interval_ms,status,last_started_at,last_completed_at,last_result,updated_at FROM time_authority_timers ORDER BY owner_app,timer_key"),
      pool.query("SELECT app_key,instance_id,status,last_seen_at,details FROM time_authority_heartbeats ORDER BY app_key"),
      pool.query("SELECT COUNT(*)::int AS total,MAX(occurred_at) AS latest_event_at FROM time_authority_events")
    ]);
    const time = utcUaTime.getStatus();
    const now = Date.now();
    const heartbeatHealthy = heartbeats.rows.length > 0 && heartbeats.rows.every(row =>
      row.status === "ONLINE" && Number.isFinite(new Date(row.last_seen_at).getTime()) &&
      now - new Date(row.last_seen_at).getTime() <= 120000
    );
    const timerHealthy = timers.rows.filter(row => row.status === "ACTIVE").every(row =>
      !row.last_result || !row.last_result.error
    );
    const operational = time.status === "SYNCHRONIZED" && heartbeatHealthy && timerHealthy;
    return {
      authority: "TRAMPILLERA TIME & EVENT AUTHORITY",
      status: operational ? "OPERATIONAL" : "DEGRADED",
      timeAuthority: time,
      timers: timers.rows,
      heartbeats: heartbeats.rows,
      events: eventCount.rows[0],
      instanceId
    };
  }

  async function getEvents(limit = 100) {
    const safeLimit = Math.min(500, Math.max(1, Number.parseInt(limit, 10) || 100));
    const result = await pool.query(
      "SELECT id,event_type,source_app,task,actor,status,result,error,evidence,occurred_at FROM time_authority_events ORDER BY occurred_at DESC,id DESC LIMIT $1",
      [safeLimit]
    );
    return result.rows;
  }

  function start() {
    if (heartbeatTimer) return;
    heartbeatTimer = setInterval(() => {
      heartbeat("trampillera", "ONLINE", { timeAuthority: utcUaTime.getStatus().status })
        .catch(error => console.error("[TIME_AUTHORITY_HEARTBEAT_ERROR]", error.message));
    }, 60000);
    heartbeatTimer.unref?.();
  }

  function stop() {
    if (heartbeatTimer) clearInterval(heartbeatTimer);
    heartbeatTimer = null;
  }

  return { initialize, recordEvent, heartbeat, markTimer, getStatus, getEvents, start, stop };
}
