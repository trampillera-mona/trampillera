import { randomUUID } from "node:crypto";
import { dryRunSchedule, validateDryRunInput } from "./scheduler.js";

export function handleDryRunRequest(req, res, registry, createRequestId = randomUUID) {
  const body = req.body || {};
  const offers = body.offers === undefined ? [] : body.offers;
  const validation = validateDryRunInput(body.task, offers);
  if (!validation.valid) {
    return res.status(400).json({
      error: "Invalid dry-run payload",
      details: validation.errors
    });
  }
  const result = dryRunSchedule(body.task, offers, { heartbeat_ttl_ms: 120000 });
  return res.json({ request_id: createRequestId(), ...result, policy: registry.policy });
}
