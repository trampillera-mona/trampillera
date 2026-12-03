import rateLimit from "express-rate-limit";

const VIDEO_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;
const clean = (value, max = 500) => typeof value === "string" ? value.trim().slice(0, max) : "";

export function normalizeYouTubeOEmbed(payload, videoId) {
  if (!VIDEO_ID_PATTERN.test(String(videoId || "")) || !payload || typeof payload !== "object") {
    return { ok: false, error: "invalid_oembed_payload" };
  }
  const title = clean(payload.title, 500);
  const creatorName = clean(payload.author_name, 200);
  let creatorUrl = "";
  let thumbnailUrl = "";
  try {
    const author = new URL(payload.author_url);
    if (author.protocol === "https:" && ["youtube.com", "www.youtube.com"].includes(author.hostname)) creatorUrl = author.toString();
  } catch {}
  try {
    const thumbnail = new URL(payload.thumbnail_url);
    if (thumbnail.protocol === "https:" && thumbnail.hostname === "i.ytimg.com") thumbnailUrl = thumbnail.toString();
  } catch {}
  if (!title || !creatorName || !thumbnailUrl) return { ok: false, error: "required_oembed_fields_missing" };
  return { ok: true, value: { videoId, title, creatorName, creatorUrl, thumbnailUrl } };
}

async function fetchYouTubeOEmbed(videoId) {
  if (!VIDEO_ID_PATTERN.test(videoId)) throw new Error("invalid_video_id");
  const watchUrl = "https://www.youtube.com/watch?v=" + encodeURIComponent(videoId);
  const endpoint = new URL("https://www.youtube.com/oembed");
  endpoint.searchParams.set("url", watchUrl);
  endpoint.searchParams.set("format", "json");
  const response = await fetch(endpoint, {
    method: "GET",
    redirect: "error",
    signal: AbortSignal.timeout(6000),
    headers: { accept: "application/json" }
  });
  if (!response.ok) throw new Error("youtube_oembed_http_" + response.status);
  const raw = await response.text();
  if (raw.length > 65536) throw new Error("youtube_oembed_response_too_large");
  const parsed = normalizeYouTubeOEmbed(JSON.parse(raw), videoId);
  if (!parsed.ok) throw new Error(parsed.error);
  return parsed.value;
}

export function createWebCodePathRouter(express, pool) {
  const router = express.Router();
  const syncLimiter = rateLimit({ windowMs: 60_000, limit: 2, standardHeaders: "draft-8", legacyHeaders: false });

  router.get("/videos", async (req, res, next) => {
    try {
      const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 12));
      const offset = Math.max(0, Number.parseInt(req.query.offset, 10) || 0);
      const category = clean(req.query.category, 30).toLowerCase();
      const level = clean(req.query.level, 30);
      const search = clean(req.query.q, 120);
      const values = [];
      const filters = ["v.active=TRUE", "s.source_status='ACTIVE'", "s.rights_status='APPROVED'"];
      if (category && ["programming", "web", "webcoder", "ai", "data", "devops", "product"].includes(category)) {
        values.push(category);
        filters.push("v.category=$" + values.length);
      }
      if (level && ["Beginner", "Intermediate", "Advanced"].includes(level)) {
        values.push(level);
        filters.push("v.level=$" + values.length);
      }
      if (search) {
        values.push("%" + search.replace(/[\\%_]/g, "\\      const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 50));
      const offset = Math.max(0, Number.parseInt(req.query.offset, 10) || 0);
      const category = clean(req.query.category, 30).toLowerCase();
      const values = [];
      const filters = ["v.active=TRUE", "s.source_status='ACTIVE'", "s.rights_status='APPROVED'"];
      if (category && ["programming", "web", "webcoder", "ai", "data", "devops", "product"].includes(category)) {
        values.push(category);
        filters.push("v.category=$" + values.length);
      }
      values.push(limit, offset);
      const result = await pool.query(`
        SELECT v.video_id,v.title,v.summary,v.category,v.level,v.language_code,v.duration_label,
          v.creator_name,v.video_url,v.thumbnail_url,v.published_at,v.metadata_status,v.last_metadata_check,
          s.publisher_name AS source_name,s.canonical_url AS source_url,s.rights_status,
          c.connector_status,m.rights_status_snapshot,m.asset_status,
          COALESCE(v.metadata->>'transcriptStatus','NOT_CONNECTED') AS transcript_status
        FROM webcodepath_video_catalog v
        JOIN jarviser_sources s ON s.id=v.source_id
        JOIN jarviser_source_connectors c ON c.source_id=s.id AND c.connector_key=s.source_key||'-oembed'
        JOIN jarviser_media_assets m ON m.id=v.media_asset_id
        WHERE ${filters.join(" AND ")} AND c.connector_status='ACTIVE'
        ORDER BY CASE v.category WHEN 'web' THEN 1 WHEN 'programming' THEN 2 WHEN 'webcoder' THEN 3 WHEN 'ai' THEN 4 WHEN 'data' THEN 5 WHEN 'devops' THEN 6 ELSE 7 END,
          v.created_at DESC
        LIMIT $${values.length - 1} OFFSET $${values.length}
      `, values);
      res.set("Cache-Control", "public, max-age=60, stale-while-revalidate=120");
      res.json({ items: result.rows, count: result.rowCount, limit, offset, source: "JARVISER_REGISTRY", parser: "YOUTUBE_OEMBED_METADATA_ONLY", transcriptExtraction: "NOT_CONNECTED" });") + "%");
        const searchParam = "$" + values.length;
        filters.push("(v.title ILIKE " + searchParam + " ESCAPE '\\\\' OR COALESCE(v.summary,'') ILIKE " + searchParam + " ESCAPE '\\\\' OR v.creator_name ILIKE " + searchParam + " ESCAPE '\\\\' OR v.category ILIKE " + searchParam + " ESCAPE '\\\\')");
      }
      values.push(limit + 1, offset);
      const result = await pool.query(`
        SELECT v.video_id,v.title,v.summary,v.category,v.level,v.language_code,v.duration_label,
          v.creator_name,v.video_url,v.thumbnail_url,v.published_at,v.metadata_status,v.last_metadata_check,
          s.publisher_name AS source_name,s.canonical_url AS source_url,s.rights_status,
          c.connector_status,m.rights_status_snapshot,m.asset_status,
          COALESCE(v.metadata->>'transcriptStatus','NOT_CONNECTED') AS transcript_status
        FROM webcodepath_video_catalog v
        JOIN jarviser_sources s ON s.id=v.source_id
        JOIN jarviser_source_connectors c ON c.source_id=s.id AND c.connector_key=s.source_key||'-oembed'
        JOIN jarviser_media_assets m ON m.id=v.media_asset_id
        WHERE ${filters.join(" AND ")} AND c.connector_status='ACTIVE'
        ORDER BY CASE v.category WHEN 'web' THEN 1 WHEN 'programming' THEN 2 WHEN 'webcoder' THEN 3 WHEN 'ai' THEN 4 WHEN 'data' THEN 5 WHEN 'devops' THEN 6 ELSE 7 END,
          v.created_at DESC
        LIMIT ${values.length - 1} OFFSET ${values.length}
      `, values);
      const hasMore = result.rows.length > limit;
      const items = hasMore ? result.rows.slice(0, limit) : result.rows;
      res.set("Cache-Control", "public, max-age=30, stale-while-revalidate=60");
      res.json({ items, count: items.length, limit, offset, hasMore, nextOffset: offset + items.length, source: "JARVISER_REGISTRY", parser: "YOUTUBE_OEMBED_METADATA_ONLY", transcriptExtraction: "NOT_CONNECTED" });
    } catch (error) { next(error); }
  });

  router.post("/videos/sync", syncLimiter, async (_req, res, next) => {
    try {
      const sources = await pool.query(`
        SELECT v.video_id,v.source_id,c.id AS connector_id
        FROM webcodepath_video_catalog v
        JOIN jarviser_sources s ON s.id=v.source_id
        JOIN jarviser_source_connectors c ON c.source_id=s.id
          AND c.connector_key=s.source_key||'-oembed'
        WHERE v.active=TRUE AND s.source_status='ACTIVE' AND s.rights_status='APPROVED'
          AND c.connector_status='ACTIVE'
        ORDER BY v.category,v.video_id
        LIMIT 50
      `);
      const results = await Promise.all(sources.rows.map(async item => {
        try {
          const metadata = await fetchYouTubeOEmbed(item.video_id);
          await pool.query(`
            UPDATE webcodepath_video_catalog
            SET title=$2,creator_name=$3,thumbnail_url=$4,metadata_status='SYNCED',
                last_metadata_check=NOW(),
                metadata=metadata || $5::jsonb,updated_at=NOW()
            WHERE video_id=$1
          `, [item.video_id, metadata.title, metadata.creatorName, metadata.thumbnailUrl, JSON.stringify({ oembed: metadata, transcriptStatus: "NOT_CONNECTED" })]);
          await pool.query(`
            UPDATE jarviser_media_assets SET metadata=metadata || $2::jsonb
            WHERE source_id=$1 AND external_asset_key=$3 AND asset_kind='VIDEO'
          `, [item.source_id, JSON.stringify({ oembed: metadata, embedOnly: true }), "youtube:" + item.video_id]);
          await pool.query("UPDATE jarviser_source_connectors SET last_checked_at=NOW(),updated_at=NOW() WHERE id=$1", [item.connector_id]);
          await pool.query(`
            INSERT INTO webcodepath_video_sync_events(video_id,source_id,connector_id,event_status,details)
            VALUES($1,$2,$3,'SYNCED',$4::jsonb)
          `, [item.video_id, item.source_id, item.connector_id, JSON.stringify({ provider: "YouTube oEmbed", metadataOnly: true, transcriptExtracted: false })]);
          return { videoId: item.video_id, status: "SYNCED" };
        } catch (error) {
          await pool.query(`
            UPDATE webcodepath_video_catalog
            SET metadata_status=CASE WHEN metadata_status='SYNCED' THEN 'SYNCED' ELSE 'UNAVAILABLE' END,
                last_metadata_check=NOW(),updated_at=NOW()
            WHERE video_id=$1
          `, [item.video_id]);
          await pool.query(`
            INSERT INTO webcodepath_video_sync_events(video_id,source_id,connector_id,event_status,details)
            VALUES($1,$2,$3,'UNAVAILABLE',$4::jsonb)
          `, [item.video_id, item.source_id, item.connector_id, JSON.stringify({ provider: "YouTube oEmbed", reason: clean(error.message, 100) })]);
          return { videoId: item.video_id, status: "UNAVAILABLE", reason: clean(error.message, 100) };
        }
      }));
      res.set("Cache-Control", "no-store");
      res.json({
        checked: results.length,
        synced: results.filter(item => item.status === "SYNCED").length,
        unavailable: results.filter(item => item.status === "UNAVAILABLE").length,
        results,
        parser: "YOUTUBE_OEMBED_METADATA_ONLY",
        transcriptExtraction: "NOT_CONNECTED"
      });
    } catch (error) { next(error); }
  });

  return router;
}
