import crypto from "node:crypto";

export const OFFICIAL_CAMERA_PORTALS = [
  { id:"klccc", name:"KLCCC · DBKL CCTV", provider:"DBKL / KLCCC", region:"Kuala Lumpur", url:"https://klccc.dbkl.gov.my/cctv-images/", publicationStatus:"OFFICIAL PORTAL", feedStatus:"NOT_VERIFIED", description:"Official Kuala Lumpur City Hall CCTV image portal. Individual camera availability varies." },
  { id:"putrajaya", name:"Putrajaya CityView", provider:"Perbadanan Putrajaya", region:"Putrajaya", url:"https://cityview.ppj.gov.my/", publicationStatus:"OFFICIAL PORTAL", feedStatus:"NOT_VERIFIED", description:"Official precinct-based traffic and CCTV snapshot portal." },
  { id:"mbmb", name:"MBMB i-Trafik", provider:"MBMB", region:"Melaka", url:"https://itrafik.mbmb.gov.my/", publicationStatus:"OFFICIAL PORTAL", feedStatus:"NOT_VERIFIED", description:"Official Melaka city traffic information portal. Direct image access is not yet confirmed." },
  { id:"llm", name:"LLM · Highway CCTV", provider:"Lembaga Lebuhraya Malaysia", region:"Malaysia highways", url:"https://www.llm.gov.my/awam/traffic", publicationStatus:"OFFICIAL PORTAL", feedStatus:"MAINTENANCE_NOTICE_REPORTED", description:"Official highway traffic portal; its public CCTV display has reported maintenance notices." },
  { id:"zoo", name:"Zoo Negara · Wildlife Camera", provider:"Zoo Negara", region:"Selangor", url:"https://www.zoonegara.my/wildlife-encounter/live-camera", publicationStatus:"OFFICIAL VENUE PAGE", feedStatus:"NOT_VERIFIED", description:"Official wildlife camera page. Stream availability and embedding vary." }
];

const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

function parseSources(raw, allowedHosts) {
  if (!raw) return [];
  let rows;
  try { rows = JSON.parse(raw); } catch { console.error("[NYONYA_CAMERA] NYONYA_CAMERA_SOURCES is not valid JSON."); return []; }
  if (!Array.isArray(rows)) return [];
  return rows.flatMap((row) => {
    if (!row || typeof row !== "object" || row.rightsApproved !== true) return [];
    const id = String(row.id || "").trim();
    let url;
    try { url = new URL(String(row.url || "")); } catch { return []; }
    if (!/^[a-z0-9][a-z0-9_-]{1,39}$/i.test(id) || url.protocol !== "https:" || !allowedHosts.has(url.hostname.toLowerCase()) || url.username || url.password) return [];
    const intervalSeconds = Math.max(60, Math.min(3600, Number(row.intervalSeconds) || 300));
    return [{ id, url: url.toString(), provider: String(row.provider || "Authorised operator").slice(0,100), intervalMs: intervalSeconds * 1000 }];
  });
}

export function createCameraGateway({ express, env = process.env, fetchImpl = fetch, now = Date.now } = {}) {
  const allowedHosts = new Set(String(env.NYONYA_CAMERA_ALLOWED_HOSTS || "").split(",").map(x => x.trim().toLowerCase()).filter(Boolean));
  const sources = parseSources(env.NYONYA_CAMERA_SOURCES, allowedHosts);
  const cache = new Map();
  const clients = new Map();
  let timer = null;
  let polling = false;
  let closed = false;
  const router = express.Router();

  async function poll(source) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetchImpl(source.url, { method:"GET", redirect:"error", signal:controller.signal, headers:{ "User-Agent":"NYONYA-Camera-Gateway/1.0 (+https://trampillera.com)" } });
      if (!response.ok) throw new Error("HTTP_" + response.status);
      const contentType = String(response.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
      if (!ALLOWED_IMAGE_TYPES.has(contentType)) throw new Error("UNSUPPORTED_CONTENT_TYPE");
      const declared = Number(response.headers.get("content-length") || 0);
      if (declared > MAX_IMAGE_BYTES) throw new Error("IMAGE_TOO_LARGE");
      const bytes = Buffer.from(await response.arrayBuffer());
      if (!bytes.length || bytes.length > MAX_IMAGE_BYTES) throw new Error("IMAGE_SIZE_INVALID");
      const digest = crypto.createHash("sha256").update(bytes).digest("hex");
      const previous = cache.get(source.id);
      cache.set(source.id, { bytes, contentType, digest, fetchedAt:now(), changed:!previous || previous.digest !== digest, lastChangedAt:!previous || previous.digest !== digest ? now() : previous.lastChangedAt });
    } catch (error) {
      const previous = cache.get(source.id);
      cache.set(source.id, { ...(previous || {}), error: String(error?.message || "FETCH_FAILED").slice(0,120), checkedAt:now() });
    } finally {
      clearTimeout(timeout);
    }
  }

  async function pollDue() {
    if (polling || closed || !sources.length) return;
    polling = true;
    try {
      const due = sources.filter(source => now() - (cache.get(source.id)?.checkedAt || cache.get(source.id)?.fetchedAt || 0) >= source.intervalMs);
      for (let i=0;i<due.length;i+=3) await Promise.allSettled(due.slice(i,i+3).map(async source => { await poll(source); const item=cache.get(source.id); if(item) item.checkedAt=now(); }));
    } finally { polling = false; }
  }

  function statusPayload() {
    const configured = new Map(sources.map(source => [source.id, source]));
    const portals = OFFICIAL_CAMERA_PORTALS.map(portal => {
      const source = configured.get(portal.id);
      const item = cache.get(portal.id);
      return {
        ...portal,
        feedStatus: item?.bytes ? "PUBLIC IMAGE" : item?.error ? "SOURCE ERROR" : source ? "CHECK PENDING" : portal.feedStatus,
        gatewayEnabled: Boolean(source),
        lastFrameAt: item?.fetchedAt ? new Date(item.fetchedAt).toISOString() : null,
        lastChangedAt: item?.lastChangedAt ? new Date(item.lastChangedAt).toISOString() : null,
        lastError: item?.error || null,
        snapshotPath: item?.bytes ? "/api/nyonya/cameras/" + portal.id + "/snapshot" : null,
        streamPath: item?.bytes ? "/api/nyonya/cameras/" + portal.id + "/stream" : null
      };
    });
    return { service:"NYONYA CAMERA GATEWAY", status:sources.length ? "CONFIGURED" : "READY_NO_AUTHORISED_FEEDS", configuredFeeds:sources.length, activeImages:portals.filter(p=>p.feedStatus==="PUBLIC IMAGE").length, pollingEnabled:sources.length>0, portals };
  }

  // Public LLM GIS catalogue: metadata only. CCTV_URL values are deliberately
  // not returned or fetched here; publication rights and direct-feed access need review.
  const llmCatalogUrl = "https://gis02.llm.gov.my/llmsmpt/rest/services/GIS_LLM/TMC/FeatureServer/0/query";
  let llmCatalogCache = null;
  let llmCatalogFetchedAt = 0;
  let llmCatalogInFlight = null;

  async function loadLlmCatalog() {
    if (llmCatalogCache && now() - llmCatalogFetchedAt < 5 * 60 * 1000) return llmCatalogCache;
    if (llmCatalogInFlight) return llmCatalogInFlight;
    llmCatalogInFlight = (async () => {
      const url = new URL(llmCatalogUrl);
      url.searchParams.set("where", "1=1");
      url.searchParams.set("outFields", "OBJECTID,Camera,Plaza_Code,Highway_Co,Date_Modif,Y,X,Highway,CCTV_URL");
      url.searchParams.set("returnGeometry", "false");
      url.searchParams.set("orderByFields", "OBJECTID");
      url.searchParams.set("resultRecordCount", "500");
      url.searchParams.set("f", "json");
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      try {
        const response = await fetchImpl(url, { method:"GET", redirect:"error", signal:controller.signal, headers:{ "Accept":"application/json", "User-Agent":"NYONYA-Camera-Gateway/1.0 (+https://trampillera.com)" } });
        if (!response.ok) throw new Error("LLM_GIS_HTTP_" + response.status);
        const raw = await response.text();
        if (raw.length > 3 * 1024 * 1024) throw new Error("LLM_GIS_RESPONSE_TOO_LARGE");
        const payload = JSON.parse(raw);
        if (payload.error) throw new Error("LLM_GIS_SERVICE_ERROR");
        const features = Array.isArray(payload.features) ? payload.features : [];
        const cameras = features.map((feature) => {
          const a = feature?.attributes || {};
          const lat = Number(a.Y), lon = Number(a.X);
          return {
            id: String(a.OBJECTID ?? ""),
            camera: String(a.Camera || "Unnamed highway camera").slice(0,120),
            highway: String(a.Highway || a.Highway_Co || "").slice(0,120),
            plazaCode: String(a.Plaza_Code || "").slice(0,60),
            lastModified: String(a.Date_Modif || "").slice(0,80),
            latitude: Number.isFinite(lat) && lat >= -90 && lat <= 90 ? lat : null,
            longitude: Number.isFinite(lon) && lon >= -180 && lon <= 180 ? lon : null,
            hasPublishedCameraReference: Boolean(String(a.CCTV_URL || "").trim())
          };
        }).filter(camera => camera.id);
        const result = {
          source: "LLM GIS · Highway CCTV Feature Layer",
          sourceUrl: "https://gis02.llm.gov.my/llmsmpt/rest/services/GIS_LLM/TMC/FeatureServer/0",
          sourcePortal: "https://www.llm.gov.my/awam/traffic",
          catalogueStatus: "PUBLIC_METADATA_ONLY",
          fetchedAt: new Date(now()).toISOString(),
          cameraRecords: cameras.length,
          recordsWithCameraReference: cameras.filter(camera => camera.hasPublishedCameraReference).length,
          exceededTransferLimit: Boolean(payload.exceededTransferLimit),
          cameras
        };
        llmCatalogCache = result;
        llmCatalogFetchedAt = now();
        return result;
      } finally {
        clearTimeout(timeout);
        llmCatalogInFlight = null;
      }
    })();
    return llmCatalogInFlight;
  }

  router.get("/llm-catalog", async (req,res) => {
    res.set("Cache-Control","no-store");
    try {
      const catalog = await loadLlmCatalog();
      res.json(catalog);
    } catch (error) {
      res.status(502).json({
        source:"LLM GIS · Highway CCTV Feature Layer",
        catalogueStatus:"SOURCE_UNAVAILABLE",
        error:String(error?.message || "LLM_GIS_FETCH_FAILED").slice(0,120)
      });
    }
  });

  router.get("/status", (_req,res) => {
    res.set("Cache-Control","no-store");
    res.json(statusPayload());
  });

  router.get("/:id/snapshot", (req,res) => {
    const item = cache.get(req.params.id);
    if (!item?.bytes) return res.status(404).json({ error:"No authorised image is currently cached for this camera." });
    res.set({ "Content-Type":item.contentType, "Cache-Control":"no-store", "X-Camera-Fetched-At":new Date(item.fetchedAt).toISOString(), "X-Camera-Content-SHA256":item.digest, "X-Content-Type-Options":"nosniff" });
    res.send(item.bytes);
  });

  router.get("/:id/stream", (req,res) => {
    const item = cache.get(req.params.id);
    if (!item?.bytes) return res.status(404).json({ error:"No authorised image is currently cached for this camera." });
    const count = clients.get(req.params.id) || 0;
    if (count >= 8) return res.status(429).json({ error:"Camera stream viewer limit reached." });
    clients.set(req.params.id,count+1);
    res.status(200);
    res.set({ "Content-Type":"multipart/x-mixed-replace; boundary=nyonya-frame", "Cache-Control":"no-store, no-cache, must-revalidate", "Connection":"keep-alive", "X-Accel-Buffering":"no" });
    res.flushHeaders?.();
    let lastDigest = "";
    const send = () => {
      const current = cache.get(req.params.id);
      if (!current?.bytes || current.digest === lastDigest || res.destroyed) return;
      lastDigest = current.digest;
      res.write("--nyonya-frame\r\nContent-Type: " + current.contentType + "\r\nContent-Length: " + current.bytes.length + "\r\nX-Camera-Fetched-At: " + new Date(current.fetchedAt).toISOString() + "\r\n\r\n");
      res.write(current.bytes);
      res.write("\r\n");
    };
    send();
    const heartbeat = setInterval(send,1000);
    req.on("close",() => { clearInterval(heartbeat); clients.set(req.params.id,Math.max(0,(clients.get(req.params.id)||1)-1)); });
  });

  function start() {
    if (timer || !sources.length) return;
    pollDue().catch(error=>console.error("[NYONYA_CAMERA_POLL]",error.message));
    timer = setInterval(() => pollDue().catch(error=>console.error("[NYONYA_CAMERA_POLL]",error.message)),5000);
    timer.unref?.();
  }
  function stop() { closed=true; if(timer) clearInterval(timer); timer=null; }
  return { router, start, stop, status:statusPayload };
}
