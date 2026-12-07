import http from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { dryRunSchedule } from "./scheduler.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 8787);
const HOST = process.env.HOST || "0.0.0.0";
const registry = JSON.parse(await readFile(path.join(__dirname, "registry.json"), "utf8"));

function send(res, status, body, type = "application/json; charset=utf-8") {
  res.writeHead(status, { "content-type": type, "cache-control": "no-store", "x-content-type-options": "nosniff" });
  res.end(type.startsWith("application/json") ? JSON.stringify(body, null, 2) : body);
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", (chunk) => {
      data += chunk;
      if (data.length > 32_768) reject(new Error("Request body too large"));
    });
    req.on("end", () => {
      try { resolve(data ? JSON.parse(data) : {}); } catch { reject(new Error("Invalid JSON")); }
    });
    req.on("error", reject);
  });
}
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  if (req.method === "GET" && url.pathname === "/health") {
    return send(res, 200, { ok: true, service: "TOCE_BROKER", version: "0.1.0", mode: registry.policy.mode, dispatch_enabled: false });
  }
  if (req.method === "GET" && url.pathname === "/api/registry") {
    return send(res, 200, { schema_version: registry.schema_version, policy: registry.policy, providers: registry.providers });
  }
  if (req.method === "POST" && url.pathname === "/api/dry-run") {
    try {
      const body = await readBody(req);
      if (!body.task || typeof body.task !== "object") return send(res, 400, { error: "task object is required" });
      const result = dryRunSchedule(body.task, Array.isArray(body.offers) ? body.offers : [], { heartbeat_ttl_ms: 120000 });
      return send(res, 200, { request_id: crypto.randomUUID(), ...result, policy: registry.policy });
    } catch (error) {
      return send(res, 400, { error: error.message });
    }
  }
  if (req.method === "GET" && (url.pathname === "/" || url.pathname === "/index.html")) {
    const html = await readFile(path.join(__dirname, "public", "index.html"), "utf8");
    return send(res, 200, html, "text/html; charset=utf-8");
  }
  return send(res, 404, { error: "Not found" });
});
server.listen(PORT, HOST, () => process.stdout.write(`TOCE Broker v0.1 listening on ${HOST}:${PORT}\n`));
