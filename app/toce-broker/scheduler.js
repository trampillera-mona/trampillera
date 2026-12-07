export const HARD_FILTERS = Object.freeze([
  "explicit_opt_in",
  "region_allowed",
  "capability_match",
  "privacy_policy_compatible",
  "isolation_attested",
  "price_known",
  "capacity_fresh",
  "provider_verified"
]);

export function evaluateOffer(task, offer, policy = {}) {
  const checks = {
    explicit_opt_in: offer.explicit_opt_in === true,
    region_allowed: !task.allowed_regions?.length || task.allowed_regions.includes(offer.region),
    capability_match: (task.required_capabilities || []).every((cap) => (offer.capabilities || []).includes(cap)),
    privacy_policy_compatible: offer.accepts_data_class === task.data_class,
    isolation_attested: offer.isolation_attested === true,
    price_known: Number.isFinite(offer.price_per_unit) && offer.price_per_unit >= 0,
    capacity_fresh: Number.isFinite(offer.last_heartbeat_ms) && Date.now() - offer.last_heartbeat_ms <= (policy.heartbeat_ttl_ms ?? 120000),
    provider_verified: offer.verification_status === "VERIFIED" && offer.provider_id
  };
  const rejected = HARD_FILTERS.filter((key) => !checks[key]);
  return { eligible: rejected.length === 0, checks, rejected };
}

export function dryRunSchedule(task, offers = [], policy = {}) {
  const evaluated = offers.map((offer) => ({
    offer_id: offer.id,
    provider_id: offer.provider_id,
    region: offer.region,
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
    mode: "DRY_RUN",
    dispatch_performed: false,
    spend_authorized: false,
    selected_offer: eligible[0] ?? null,
    eligible_count: eligible.length,
    evaluated_count: evaluated.length,
    evaluations: evaluated,
    reason: eligible.length ? "A verified candidate passed all hard filters. No dispatch was performed." : "No offer passed every mandatory filter. No dispatch was performed."
  };
}
