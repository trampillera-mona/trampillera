import { fetchEurostatHousePriceIndex } from "./adapters/eurostat.js";
import { fetchOsmContext } from "./adapters/osm.js";

const SYNC_INTERVAL_MS = 12 * 60 * 60 * 1000;
const INITIAL_DELAY_MS = 15 * 1000;
const LOCK_KEY = 781204261;
const GEO_CODES = ["RS", "LU"];
const OSM_AREAS = [
  { key: "vranje-serbia", bbox: [42.50, 21.75, 42.60, 21.95] },
  { key: "luxembourg-city", bbox: [49.58, 6.05, 49.68, 6.25] }
];

async function beginRun(client, sourceId, runType) {
  const result = await client.query(
    "INSERT INTO luximmo_sync_runs(source_id,run_type,status) VALUES($1,$2,'RUNNING') RETURNING id",
    [sourceId, runType]
  );
  return result.rows[0].id;
}

async function finishRun(client, runId, seen, written) {
  await client.query(
    "UPDATE luximmo_sync_runs SET status='SUCCEEDED',records_seen=$2,records_written=$3,finished_at=NOW() WHERE id=$1",
    [runId, seen, written]
  );
}

async function failRun(client, sourceId, runId, error) {
  const message = String(error?.message || "SYNC_FAILED").slice(0, 500);
  await client.query(
    "UPDATE luximmo_sync_runs SET status='FAILED',error_code=$2,error_message=$3,finished_at=NOW() WHERE id=$1",
    [runId, message.slice(0, 80), message]
  );
  await client.query(
    "UPDATE luximmo_source_registry SET status='DEGRADED',last_attempt_at=NOW(),last_error=$2,updated_at=NOW() WHERE id=$1",
    [sourceId, message]
  );
}

async function syncEurostat(client, source) {
  for (const geo of GEO_CODES) {
    const runId = await beginRun(client, source.id, "EUROSTAT_HPI");
    try {
      const result = await fetchEurostatHousePriceIndex({ geo });
      let written = 0;
      for (const row of result.rows) {
        await client.query(
          "INSERT INTO luximmo_market_observations(source_id,indicator_key,geography_code,geography_name,period,value,unit,price_basis,methodology,observation_flags,dimensions,source_updated_at) VALUES($1,'HOUSE_PRICE_INDEX',$2,$2,$3,$4,$5,'INDEX','Eurostat quarterly house price index; not a per-square-metre price or individual sale price.',$6,$7::jsonb,NULL) ON CONFLICT(source_id,indicator_key,geography_code,period,dimensions) DO UPDATE SET value=EXCLUDED.value,unit=EXCLUDED.unit,observation_flags=EXCLUDED.observation_flags,retrieved_at=NOW()",
          [source.id, row.geographyCode, row.period, row.value, row.unit, String(row.dimensions.obs_status || "").slice(0, 40), JSON.stringify(row.dimensions)]
        );
        written++;
      }
      await finishRun(client, runId, result.rows.length, written);
      await client.query(
        "UPDATE luximmo_source_registry SET status='CONNECTED',last_attempt_at=NOW(),last_success_at=NOW(),last_error='',updated_at=NOW() WHERE id=$1",
        [source.id]
      );
      console.log(JSON.stringify({ event: "luximmo_open_data_sync", source: "Eurostat", geo, runId, recordsSeen: result.rows.length, recordsWritten: written, classification: "OFFICIAL_INDEX_NOT_TRANSACTION_LEVEL" }));
    } catch (error) {
      await failRun(client, source.id, runId, error);
      console.error(JSON.stringify({ event: "luximmo_open_data_sync_failed", source: "Eurostat", geo, runId, error: String(error?.message || error) }));
    }
  }
}

async function syncOsm(client, source) {
  for (const area of OSM_AREAS) {
    const runId = await beginRun(client, source.id, "OSM_CONTEXT");
    try {
      const result = await fetchOsmContext({ bbox: area.bbox });
      let written = 0;
      for (const feature of result.features) {
        await client.query(
          "INSERT INTO luximmo_spatial_features(source_id,feature_key,feature_type,name,latitude,longitude,properties) VALUES($1,$2,$3,$4,$5,$6,$7::jsonb) ON CONFLICT(source_id,feature_key) DO UPDATE SET feature_type=EXCLUDED.feature_type,name=EXCLUDED.name,latitude=EXCLUDED.latitude,longitude=EXCLUDED.longitude,properties=EXCLUDED.properties,retrieved_at=NOW()",
          [source.id, feature.type + ":" + feature.id, feature.tags.amenity || feature.tags.public_transport || feature.tags.railway || "osm_feature", feature.name, feature.latitude, feature.longitude, JSON.stringify({ ...feature.tags, sync_area: area.key, attribution: result.attribution })]
        );
        written++;
      }
      await finishRun(client, runId, result.features.length, written);
      await client.query(
        "UPDATE luximmo_source_registry SET status='CONNECTED',last_attempt_at=NOW(),last_success_at=NOW(),last_error='',updated_at=NOW() WHERE id=$1",
        [source.id]
      );
      console.log(JSON.stringify({ event: "luximmo_open_data_sync", source: "OpenStreetMap", area: area.key, runId, recordsSeen: result.features.length, recordsWritten: written, attribution: result.attribution }));
    } catch (error) {
      await failRun(client, source.id, runId, error);
      console.error(JSON.stringify({ event: "luximmo_open_data_sync_failed", source: "OpenStreetMap", area: area.key, runId, error: String(error?.message || error) }));
    }
  }
}

export async function runLuximmoOpenDataSync(pool) {
  const client = await pool.connect();
  let locked = false;
  try {
    const lock = await client.query("SELECT pg_try_advisory_lock($1) AS locked", [LOCK_KEY]);
    locked = lock.rows[0]?.locked === true;
    if (!locked) {
      console.log(JSON.stringify({ event: "luximmo_open_data_sync_skipped", reason: "another_instance_holds_lock" }));
      return { skipped: true };
    }
    const sources = await client.query(
      "SELECT id,source_key FROM luximmo_source_registry WHERE access_model='OPEN' AND rights_status='APPROVED' AND status<>'DISABLED' AND source_key IN ('eurostat-prc-hpi-q','osm-overpass-context')"
    );
    const byKey = new Map(sources.rows.map((source) => [source.source_key, source]));
    if (byKey.has("eurostat-prc-hpi-q")) await syncEurostat(client, byKey.get("eurostat-prc-hpi-q"));
    if (byKey.has("osm-overpass-context")) await syncOsm(client, byKey.get("osm-overpass-context"));
    return { skipped: false, sources: sources.rows.map((source) => source.source_key) };
  } finally {
    if (locked) await client.query("SELECT pg_advisory_unlock($1)", [LOCK_KEY]).catch(() => {});
    client.release();
  }
}

export function startLuximmoOpenDataSync(pool) {
  if (process.env.LUXIMMO_OPEN_DATA_AUTO_SYNC === "false") return () => {};
  let running = false;
  const execute = async () => {
    if (running) return;
    running = true;
    try {
      await runLuximmoOpenDataSync(pool);
    } catch (error) {
      console.error(JSON.stringify({ event: "luximmo_open_data_sync_worker_error", error: String(error?.message || error) }));
    } finally {
      running = false;
    }
  };
  const initial = setTimeout(execute, INITIAL_DELAY_MS);
  initial.unref?.();
  const interval = setInterval(execute, SYNC_INTERVAL_MS);
  interval.unref?.();
  return () => { clearTimeout(initial); clearInterval(interval); };
}
