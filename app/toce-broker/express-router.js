import express from "express";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { dryRunSchedule, validateDryRunInput } from "./scheduler.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const registry = JSON.parse(readFileSync(path.join(here, "registry.json"), "utf8"));

export function createToceRouter() {
  const router = express.Router();
  router.get("/health", (_req, res) => res.json({
    ok: true, service: "TOCE_BROKER", version: "0.1.0",
    mode: registry.policy.mode, dispatch_enabled: false
  }));
  router.get("/api/registry", (_req, res) => res.json({
    schema_version: registry.schema_version, policy: registry.policy, providers: registry.providers
  }));
  router.post("/api/dry-run", (req, res) => {
    const body = req.body || {};
    const offers = body.offers === undefined ? [] : body.offers;
    const validation = validateDryRunInput(body.task, offers);
    if (!validation.valid) {
      return res.status(400).json({
        error: "Invalid dry-run payload",
        details: validation.errors
      });
    }
    const result = dryRunSchedule(body.task, offers, {
      heartbeat_ttl_ms: 120000
    });
    return res.json({ request_id: randomUUID(), ...result, policy: registry.policy });
  });
  router.use(express.static(path.join(here, "public"), {
    index: "index.html",
    setHeaders(res, filePath) {
      if (filePath.endsWith(".html")) res.setHeader("Cache-Control", "no-store");
    }
  }));
  return router;
}
