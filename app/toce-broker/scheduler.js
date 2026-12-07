export const HARD_FILTERS = Object.freeze([
  "explicit_opt_in", "region_allowed", "capability_match", "privacy_policy_compatible",
  "isolation_attested", "price_known", "capacity_fresh", "provider_verified"
]);

const isRecord = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const isLabel = (value) => typeof value === "string" && /^[A-Z][A-Z0-9_-]{0,39}$/.test(value);
const isStringList = (value, maxItems, maxLength) =>
  Array.isArray(value) && value.length <= maxItems &&
  value.every((item) => typeof item === "string" && item.trim().length > 0 && item.length <= maxLength);

export function validateDryRunInput(task, offers = []) {
  const errors = [];
  if (!isRecord(task)) return { valid: false, errors: ["task must be an object"] };
  if (task.id !== undefined && (typeof task.id !== "string" || task.id.length > 120)) {
    errors.push("task.id must be a string of at most 120 characters");
  }
  if (task.data_class === undefined || !isLabel(task.data_class)) {
    errors.push("task.data_class must be an uppercase data-class label");
  }
  if (task.required_capabilities !== undefined &&
      !isStringList(task.required_capabilities, 32, 80)) {
    errors.push("task.required_capabilities must be an array of at most 32 non-empty strings (80 characters each)");
  }
  if (task.allowed_regions !== undefined &&
      !isStringList(task.allowed_regions, 20, 80)) {
    errors.push("task.allowed_regions must be an array of at most 20 non-empty strings (80 characters each)");
  }
  if (!Array.isArray(offers)) {
    errors.push("offers must be an array");
    return { valid: false, errors };
  }
  if (offers.length > 250) errors.push("offers may contain at most 250 entries");

  const seenOfferIds = new Set();
  offers.slice(0, 250).forEach((offer, index) => {
    const prefix = `offers[${index}]`;
    if (!isRecord(offer)) {
      errors.push(`${prefix} must be an object`);
      return;
    }
    if (typeof offer.id === "string" && offer.id.trim()) {
      if (seenOfferIds.has(offer.id)) errors.push(`${prefix}.id must be unique within the request`);
      seenOfferIds.add(offer.id);
    }
    for (const field of ["id", "provider_id", "region", "accepts_data_class", "verification_status"]) {
      if (typeof offer[field] !== "string" || offer[field].trim().length === 0 || offer[field].length > 120) {
        errors.push(`${prefix}.${field} must be a string of at most 120 characters`);
      }
    }
    if (!isLabel(offer.accepts_data_class)) {
      errors.push(`${prefix}.accepts_data_class must be an uppercase data-class label`);
    }
    if (!isLabel(offer.verification_status)) {
      errors.push(`${prefix}.verification_status must be an uppercase status label`);
    }
    if (!isStringList(offer.capabilities, 64, 80)) {
      errors.push(`${prefix}.capabilities must be an array of at most 64 non-empty strings (80 characters each)`);
    }
    if (typeof offer.explicit_opt_in !== "boolean") {
      errors.push(`${prefix}.explicit_opt_in must be boolean`);
    }
    if (typeof offer.isolation_attested !== "boolean") {
      errors.push(`${prefix}.isolation_attested must be boolean`);
    }
    if (offer.price_per_unit !== undefined && offer.price_per_unit !== null &&
        (!Number.isFinite(offer.price_per_unit) || offer.price_per_unit < 0)) {
      errors.push(`${prefix}.price_per_unit must be a non-negative number or null`);
    }
    if (offer.last_heartbeat_ms !== undefined && offer.last_heartbeat_ms !== null &&
        !Number.isFinite(offer.last_heartbeat_ms)) {
      errors.push(`${prefix}.last_heartbeat_ms must be a number or null`);
    }
    if (offer.latency_ms !== undefined && offer.latency_ms !== null &&
        (!Number.isFinite(offer.latency_ms) || offer.latency_ms < 0)) {
      errors.push(`${prefix}.latency_ms must be a non-negative number or null`);
    }
  });

  return { valid: errors.length === 0, errors };
}

export function evaluateOffer(task, offer, policy = {}) {
  const checks = {
    explicit_opt_in: offer.explicit_opt_in === true,
    region_allowed: !task.allowed_regions?.length || task.allowed_regions.includes(offer.region),
    capability_match: (task.required_capabilities || []).every((cap) => (offer.capabilities || []).includes(cap)),
    privacy_policy_compatible: offer.accepts_data_class === task.data_class,
    isolation_attested: offer.isolation_attested === true,
    price_known: Number.isFinite(offer.price_per_unit) && offer.price_per_unit >= 0,
    capacity_fresh: Number.isFinite(offer.last_heartbeat_ms) && Date.now() - offer.last_heartbeat_ms <= (policy.heartbeat_ttl_ms ?? 120000),
    provider_verified: offer.verification_status === "VERIFIED" && Boolean(offer.provider_id)
  };
  const rejected = HARD_FILTERS.filter((key) => !checks[key]);
  return { eligible: rejected.length === 0, checks, rejected };
}

export function dryRunSchedule(task, offers = [], policy = {}) {
  const evaluated = offers.map((offer) => ({
    offer_id: offer.id, provider_id: offer.provider_id, region: offer.region,
    evaluation: evaluateOffer(task, offer, policy)
  }));
  const eligible = evaluated.filter((item) => item.evaluation.eligible);
  eligible.sort((a, b) => {
    const aa = offers.find((x) => x.id === a.offer_id);
    const bb = offers.find((x) => x.id === b.offer_id);
    return (aa.price_per_unit - bb.price_per_unit) ||
      ((aa.latency_ms ?? Number.MAX_SAFE_INTEGER) - (bb.latency_ms ?? Number.MAX_SAFE_INTEGER));
  });
  return {
    mode: "DRY_RUN", dispatch_performed: false, spend_authorized: false,
    selected_offer: eligible[0] ?? null, eligible_count: eligible.length,
    evaluated_count: evaluated.length, evaluations: evaluated,
    reason: eligible.length
      ? "A verified candidate passed all hard filters. No dispatch was performed."
      : "No offer passed every mandatory filter. No dispatch was performed."
  };
}
