import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { parser } = require("stream-json");
const { pick } = require("stream-json/filters/Pick.js");
const { streamArray } = require("stream-json/streamers/StreamArray.js");
import { fetchEurostatHousePriceIndex } from "./adapters/eurostat.js";
import { fetchOsmContext } from "./adapters/osm.js";

const SYNC_INTERVAL_MS = 12 * 60 * 60 * 1000;
const INITIAL_DELAY_MS = 60 * 1000;
const LOCK_KEY = 781204261;
const GEO_CODES = ["LU"];
const OSM_AREAS = [
  { key: "vranje-serbia", bbox: [42.50, 21.75, 42.60, 21.95] },
  { key: "luxembourg-city", bbox: [49.58, 6.05, 49.68, 6.25] }
];
const ADDRESS_DATASET_VERSION = "2026-12-14";
const ADDRESS_GEOJSON_URL = "https://download.data.public.lu/resources/adresses-georeferencees-bd-adresses/20261214-033139/addresses.geojson";

function sourceIsDue(source) {
  if (!source.last_success_at) return true;
  const last = new Date(source.last_success_at).getTime();
  const interval = Math.max(1, Number(source.refresh_interval_hours) || 24) * 60 * 60 * 1000;
  return !Number.isFinite(last) || Date.now() - last >= interval;
}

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
          [source.id, feature.type + ":" + feature.id, feature.tags.amenity || feature.tags.public_transport || feature.tags.railway || "osm_feature", feature.name, feature.latitude, feature.longitude, JSON.stringify({ ...feature.tags, sync_area: area.key, attribution: result.attribution, endpoint: result.endpoint })]
        );
        written++;
      }
      await finishRun(client, runId, result.features.length, written);
      await client.query(
        "UPDATE luximmo_source_registry SET status='CONNECTED',last_attempt_at=NOW(),last_success_at=NOW(),last_error='',updated_at=NOW() WHERE id=$1",
        [source.id]
      );
      console.log(JSON.stringify({ event: "luximmo_open_data_sync", source: "OpenStreetMap", area: area.key, runId, recordsSeen: result.features.length, recordsWritten: written, attribution: result.attribution, endpoint: result.endpoint }));
    } catch (error) {
      await failRun(client, source.id, runId, error);
      console.error(JSON.stringify({ event: "luximmo_open_data_sync_failed", source: "OpenStreetMap", area: area.key, runId, error: String(error?.message || error) }));
    }
  }
}

function getAddressName(properties, featureKey) {
  const entries = Object.entries(properties || {});
  const find = (pattern) => {
    const item = entries.find(([key, value]) => pattern.test(key.toLowerCase()) && value !== null && value !== undefined && String(value).trim() !== "");
    return item ? String(item[1]).trim() : "";
  };
  const direct = find(/^(address|full.?address|formatted.?address|name)$/);
  if (direct) return direct.slice(0, 240);
  const number = find(/^(postnumber|house.?number|street.?number|number|numero)$/);
  const street = find(/^(street|street.?name|road|voie)$/);
  const postcode = find(/^(zip|postcode|postal.?code|code.?postal)$/);
  const locality = find(/^(locality|locality.?name|commune|city)$/);
  const composed = [number, street, postcode, locality].filter(Boolean).join(" ");
  return (composed || "Address " + featureKey).slice(0, 240);
}

function stableAddressKey(feature, properties, coordinates) {
  const candidates = [feature?.id, properties?.id, properties?.ID, properties?.id_address, properties?.id_caclr_address, properties?.id_caclr_address]
    .filter((value) => value !== undefined && value !== null && String(value).trim() !== "");
  const streetId = properties?.id_caclr_street;
  const houseNumber = properties?.postnumber;
  if (streetId && houseNumber) return "address:" + String(streetId) + ":" + String(houseNumber).slice(0, 80);
  if (candidates.length) return "address:" + String(candidates[0]).slice(0, 180);
  return "address:sha256:" + createHash("sha256").update(JSON.stringify([coordinates, properties])).digest("hex");
}

async function writeAddressBatch(client, sourceId, batch) {
  if (!batch.length) return 0;
  const payload = JSON.stringify(batch);
  const result = await client.query(
    "INSERT INTO luximmo_spatial_features(source_id,feature_key,feature_type,name,latitude,longitude,properties) SELECT $1,item->>'key','address',item->>'name',(item->>'latitude')::double precision,(item->>'longitude')::double precision,item->'properties' FROM jsonb_array_elements($2::jsonb) AS item ON CONFLICT(source_id,feature_key) DO UPDATE SET feature_type=EXCLUDED.feature_type,name=EXCLUDED.name,latitude=EXCLUDED.latitude,longitude=EXCLUDED.longitude,properties=EXCLUDED.properties,retrieved_at=NOW()",
    [sourceId, payload]
  );
  return result.rowCount || batch.length;
}

async function syncGeoBaseAddresses(client, source) {
  await client.query("UPDATE luximmo_sync_runs SET status='FAILED',error_code='WORKER_RESTARTED',error_message='Previous address import was interrupted by a process restart.',finished_at=NOW() WHERE source_id=$1 AND run_type='GEOBASE_ADDRESSES' AND status='RUNNING'", [source.id]);
  const runId = await beginRun(client, source.id, "GEOBASE_ADDRESSES");
  let seen = 0;
  let written = 0;
  let batch = [];
  try {
    await client.query("UPDATE luximmo_source_registry SET status='CONFIGURED',last_attempt_at=NOW(),last_error='',updated_at=NOW() WHERE id=$1", [source.id]);
    const response = await fetch(ADDRESS_GEOJSON_URL, {
      headers: { accept: "application/geo+json, application/json", "user-agent": "TRAMPILLERA.REALTY/0.1 (https://trampillera.com)" },
      signal: AbortSignal.timeout(600000)
    });
    if (!response.ok || !response.body) throw new Error("GEOBASE_ADDRESSES_HTTP_" + response.status);
    const features = streamArray();
    const parseTask = pipeline(Readable.fromWeb(response.body), parser(), pick({ filter: "features" }), features);
    try {
    for await (const entry of features) {
      const feature = entry.value || {};
      const properties = feature.properties && typeof feature.properties === "object" ? feature.properties : {};
      const coordinates = feature.geometry?.type === "Point" ? feature.geometry.coordinates : null;
      if (!Array.isArray(coordinates) || coordinates.length < 2) continue;
      const longitude = Number(coordinates[0]);
      const latitude = Number(coordinates[1]);
      if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) continue;
      const key = stableAddressKey(feature, properties, coordinates);
      batch.push({
        key,
        name: getAddressName(properties, key),
        latitude,
        longitude,
        properties: { ...properties, dataset_version: ADDRESS_DATASET_VERSION, source_dataset: "BD-Adresses", license: "CC0", attribution: "Administration du cadastre et de la topographie, Luxembourg" }
      });
      seen++;
      if (batch.length >= 500) {
        written += await writeAddressBatch(client, source.id, batch);
        batch = [];
      }
    }
    if (batch.length) written += await writeAddressBatch(client, source.id, batch);
    await parseTask;
    } catch (error) {
      await parseTask.catch(() => {});
      throw error;
    }
    if (!seen) throw new Error("GEOBASE_ADDRESSES_EMPTY_FEATURE_COLLECTION");
    await client.query(
      "DELETE FROM luximmo_spatial_features WHERE source_id=$1 AND feature_type='address' AND COALESCE(properties->>'dataset_version','')<>$2",
      [source.id, ADDRESS_DATASET_VERSION]
    );
    await finishRun(client, runId, seen, written);
    await client.query(
      "UPDATE luximmo_source_registry SET status='CONNECTED',last_attempt_at=NOW(),last_success_at=NOW(),last_error='',updated_at=NOW() WHERE id=$1",
      [source.id]
    );
    console.log(JSON.stringify({ event: "luximmo_open_data_sync", source: "Luxembourg BD-Adresses", runId, recordsSeen: seen, recordsWritten: written, datasetVersion: ADDRESS_DATASET_VERSION, license: "CC0" }));
  } catch (error) {
    await failRun(client, source.id, runId, error);
    console.error(JSON.stringify({ event: "luximmo_open_data_sync_failed", source: "Luxembourg BD-Adresses", runId, recordsSeen: seen, recordsWritten: written, error: String(error?.message || error) }));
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
    const result = await client.query(
      "SELECT id,source_key,refresh_interval_hours,last_success_at FROM luximmo_source_registry WHERE access_model='OPEN' AND rights_status='APPROVED' AND status<>'DISABLED' AND source_key IN ('eurostat-prc-hpi-q','osm-overpass-context','luxembourg-geobase-addresses')"
    );
    const byKey = new Map(result.rows.map((source) => [source.source_key, source]));
    const eurostat = byKey.get("eurostat-prc-hpi-q");
    const osm = byKey.get("osm-overpass-context");
    const addresses = byKey.get("luxembourg-geobase-addresses");
    if (eurostat && sourceIsDue(eurostat)) await syncEurostat(client, eurostat);
    if (osm && sourceIsDue(osm)) await syncOsm(client, osm);
    if (addresses && sourceIsDue(addresses)) await syncGeoBaseAddresses(client, addresses);
    return { skipped: false, sources: result.rows.filter(sourceIsDue).map((source) => source.source_key) };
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
