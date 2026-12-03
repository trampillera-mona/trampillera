import pg from "pg";
import { resolveDatabaseSchema, buildDatabaseSearchPath } from "../db-schema.js";

const VIDEO_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;
const MAX_FEED_BYTES = 2 * 1024 * 1024;
const MAX_ENTRIES_PER_SOURCE = 15;

export function parseYouTubeFeed(xml, expectedChannelId = "") {
  if (typeof xml !== "string" || Buffer.byteLength(xml, "utf8") > MAX_FEED_BYTES) {
    throw new Error("youtube_feed_invalid_or_too_large");
  }
  const entries = [];
  const seen = new Set();
  for (const match of xml.matchAll(/<entry\\b[^>]*>([\\s\\S]*?)<\\/entry>/gi)) {
    const body = match[1];
    const id = body.match(/<yt:videoId>([^<]+)<\\/yt:videoId>/i)?.[1]?.trim() || "";
    const channelId = body.match(/<yt:channelId>([^<]+)<\\/yt:channelId>/i)?.[1]?.trim() || "";
    const published = body.match(/<published>([^<]+)<\\/published>/i)?.[1]?.trim() || "";
    if (!VIDEO_ID_PATTERN.test(id) || seen.has(id)) continue;
    if (expectedChannelId && channelId !== expectedChannelId) continue;
    const date = new Date(published);
    if (!published || Number.isNaN(date.getTime())) continue;
    seen.add(id);
    entries.push({ videoId: id, channelId, publishedAt: date.toISOString().slice(0, 10) });
    if (entries.length >= MAX_ENTRIES_PER_SOURCE) break;
  }
  return entries;
}

export function classifyVideoCategory(title) {
  const value = String(title || "").toLowerCase();
  if (/\\b(agentic? ai|ai agent|artificial intelligence|machine learning|deep learning|llm|generative ai|neural network)\\b/.test(value)) return "ai";
  if (/\\b(sql|database|data science|data analysis|statistics|pandas|numpy|visuali[sz]ation|analytics)\\b/.test(value)) return "data";
  if (/\\b(docker|kubernetes|devops|linux|git|github|ci\\/cd|deployment|cloud infrastructure)\\b/.test(value)) return "devops";
  if (/\\b(html|css|javascript|typescript|react|next\\.js|node\\.js|frontend|front-end|web development|full.?stack|express|vue|angular)\\b/.test(value)) return "web";
  if (/\\b(webcoder|coding agent|code agent|programming agent)\\b/.test(value)) return "webcoder";
  return "programming";
}

async function fetchFeed(url, fetchImpl) {
  const response = await fetchImpl(url, {
    method: "GET",
    redirect: "error",
    signal: AbortSignal.timeout(12000),
    headers: { accept: "application/atom+xml, application/xml, text/xml" }
  });
  if (!response.ok) throw new Error("youtube_rss_http_" + response.status);
  const xml = await response.text();
  if (Buffer.byteLength(xml, "utf8") > MAX_FEED_BYTES) throw new Error("youtube_feed_too_large");
  return xml;
}

async function fetchOEmbed(videoId, fetchImpl) {
  if (!VIDEO_ID_PATTERN.test(videoId)) throw new Error("invalid_video_id");
  const endpoint = new URL("https://www.youtube.com/oembed");
  endpoint.searchParams.set("url", "https://www.youtube.com/watch?v=" + videoId);
  endpoint.searchParams.set("format", "json");
  const response = await fetchImpl(endpoint, {
    method: "GET",
    redirect: "error",
    signal: AbortSignal.timeout(8000),
    headers: { accept: "application/json" }
  });
  if (!response.ok) throw new Error("youtube_oembed_http_" + response.status);
  const payload = await response.json();
  const title = typeof payload.title === "string" ? payload.title.trim().slice(0, 500) : "";
  const creatorName = typeof payload.author_name === "string" ? payload.author_name.trim().slice(0, 200) : "";
  let thumbnailUrl = "";
  try {
    const thumbnail = new URL(payload.thumbnail_url);
    if (thumbnail.protocol === "https:" && thumbnail.hostname === "i.ytimg.com") thumbnailUrl = thumbnail.toString();
  } catch {}
  if (!title || !creatorName || !thumbnailUrl) throw new Error("youtube_oembed_metadata_incomplete");
  return { title, creatorName, thumbnailUrl };
}

async function mapLimit(items, concurrency, callback) {
  const output = new Array(items.length);
  let cursor = 0;
  async function run() {
    while (cursor < items.length) {
      const index = cursor++;
      try { output[index] = await callback(items[index]); }
      catch (error) { output[index] = { failed: true, error: String(error?.message || error).slice(0, 120) }; }
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, run));
  return output;
}

async function registerVideo(pool, source, entry, metadata) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const asset = await client.query(
      "INSERT INTO jarviser_media_assets(id,source_id,asset_kind,source_uri,external_asset_key,rights_status_snapshot,asset_status,metadata) " +
      "VALUES(gen_random_uuid(),$1,'VIDEO',$2,$3,'APPROVED','REGISTERED',$4::jsonb) " +
      "ON CONFLICT(source_id,external_asset_key,asset_kind) DO UPDATE SET metadata=jarviser_media_assets.metadata||EXCLUDED.metadata " +
      "RETURNING id",
      [source.id, "https://www.youtube.com/watch?v=" + entry.videoId, "youtube:" + entry.videoId,
        JSON.stringify({ provider: "YouTube", embedOnly: true, metadataOnly: true, transcriptStatus: "NOT_CONNECTED", discoveredBy: "YOUTUBE_RSS" })]
    );
    const category = classifyVideoCategory(metadata.title);
    const result = await client.query(
      "INSERT INTO webcodepath_video_catalog(video_id,source_id,media_asset_id,title,summary,category,level,language_code,duration_label,creator_name,video_url,thumbnail_url,published_at,metadata_status,metadata) " +
      "VALUES($1,$2,$3,$4,'',$5,'All levels','en','Video lesson',$6,$7,$8,$9,'SYNCED',$10::jsonb) " +
      "ON CONFLICT(video_id) DO NOTHING RETURNING video_id",
      [entry.videoId, source.id, asset.rows[0].id, metadata.title, category, metadata.creatorName,
        "https://www.youtube.com/watch?v=" + entry.videoId, metadata.thumbnailUrl, entry.publishedAt,
        JSON.stringify({ discoveredBy: "YOUTUBE_RSS", sourceFeed: source.feed_url, transcriptStatus: "NOT_CONNECTED", metadataOnly: true })]
    );
    if (!result.rowCount) {
      await client.query(
        "UPDATE webcodepath_video_catalog SET title=$2,creator_name=$3,thumbnail_url=$4,metadata_status='SYNCED',last_metadata_check=NOW(),updated_at=NOW(),metadata=metadata||$5::jsonb WHERE video_id=$1",
        [entry.videoId, metadata.title, metadata.creatorName, metadata.thumbnailUrl,
          JSON.stringify({ lastDiscoveredAt: new Date().toISOString(), transcriptStatus: "NOT_CONNECTED" })]
      );
    }
    await client.query("COMMIT");
    return { inserted: Boolean(result.rowCount), videoId: entry.videoId };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally { client.release(); }
}

export async function discoverApprovedYouTubeVideos({ pool, fetchImpl = fetch, logger = console }) {
  const sources = await pool.query(
    "SELECT s.id,s.source_key,c.config->>'feedUrl' AS feed_url,c.config->>'channelId' AS channel_id " +
    "FROM jarviser_sources s JOIN jarviser_source_connectors c ON c.source_id=s.id " +
    "WHERE s.source_status='ACTIVE' AND s.rights_status='APPROVED' AND c.connector_status='ACTIVE' " +
    "AND c.connector_type='OFFICIAL_API' AND c.config->>'discovery'='youtube_rss_metadata_only' " +
    "AND c.config->>'feedUrl' IS NOT NULL ORDER BY s.source_key"
  );
  let discovered = 0, inserted = 0, refreshed = 0, failed = 0;
  for (const source of sources.rows) {
    try {
      const xml = await fetchFeed(source.feed_url, fetchImpl);
      const entries = parseYouTubeFeed(xml, source.channel_id);
      const results = await mapLimit(entries, 3, async entry => {
        const metadata = await fetchOEmbed(entry.videoId, fetchImpl);
        return registerVideo(pool, source, entry, metadata);
      });
      const successes = results.filter(item => item && !item.failed);
      discovered += entries.length;
      inserted += successes.filter(item => item.inserted).length;
      refreshed += successes.filter(item => !item.inserted).length;
      failed += results.filter(item => !item || item.failed).length;
      await pool.query("UPDATE jarviser_source_connectors SET last_checked_at=NOW(),updated_at=NOW() WHERE source_id=$1 AND connector_key=$2", [source.id, source.source_key + "-oembed"]);
      logger.info(JSON.stringify({ event: "webcodepath_source_discovery", source: source.source_key, discovered: entries.length, inserted: successes.filter(item => item.inserted).length, refreshed: successes.filter(item => !item.inserted).length, failed: results.filter(item => !item || item.failed).length }));
    } catch (error) {
      failed++;
      logger.error(JSON.stringify({ event: "webcodepath_source_discovery_failed", source: source.source_key, error: String(error?.message || error).slice(0, 160) }));
    }
  }
  return { sources: sources.rowCount, discovered, inserted, refreshed, failed, mode: "METADATA_ONLY" };
}

async function main() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required.");
  const schema = resolveDatabaseSchema(process.env.DB_SCHEMA || "public");
  const pool = new pg.Pool({
    connectionString: process.env.DATABASE_URL,
    options: buildDatabaseSearchPath(schema) ? "-c search_path=" + buildDatabaseSearchPath(schema) : undefined,
    max: 3,
    idleTimeoutMillis: 10000,
    connectionTimeoutMillis: 5000,
    ssl: process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: true } : undefined
  });
  try {
    const result = await discoverApprovedYouTubeVideos({ pool });
    console.log(JSON.stringify({ event: "webcodepath_discovery_complete", ...result }));
  } finally { await pool.end(); }
}

if (process.argv[1] && import.meta.url === new URL("file://" + process.argv[1]).href) {
  main().catch(error => {
    console.error(JSON.stringify({ event: "webcodepath_discovery_fatal", error: String(error?.message || error).slice(0, 200) }));
    process.exit(1);
  });
}
