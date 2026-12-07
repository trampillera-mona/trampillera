const isRecord = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const safeId = (value, field) => {
  if (typeof value !== "string" || !value.trim()) throw new TypeError(`${field} must be a non-empty string`);
  return value.trim();
};
const stringList = (value, field) => {
  if (!Array.isArray(value) || value.some((item) => typeof item !== "string" || !item.trim())) {
    throw new TypeError(`${field} must be an array of non-empty strings`);
  }
  return [...new Set(value)];
};

/**
 * Converts declared TOCE node/offer manifests into OLAMAQ v0.6 snapshot shape.
 * This is metadata analysis only: it does not probe, verify, schedule or execute nodes.
 */
export function buildOlamaqCapabilitySnapshot({
  nodes = [],
  offers = [],
  policy = {
    mode: "OBSERVE_AND_DRY_RUN",
    dispatch_enabled: false,
    paid_execution_enabled: false,
    default_spend_limit: 0
  },
  project = "TOCE Capability Snapshot"
} = {}) {
  if (!Array.isArray(nodes) || !Array.isArray(offers)) {
    throw new TypeError("nodes and offers must be arrays");
  }
  if (!isRecord(policy)) throw new TypeError("policy must be an object");
  if (policy.dispatch_enabled !== false || policy.paid_execution_enabled !== false ||
      policy.default_spend_limit !== 0) {
    throw new Error("Capability bridge requires dispatch disabled, paid execution disabled and zero spend limit");
  }

  const graphNodes = [];
  const edges = [];
  const providers = new Set();
  const nodeIds = new Set();
  const offerIds = new Set();
  const addProvider = (providerId) => {
    if (providers.has(providerId)) return;
    providers.add(providerId);
    graphNodes.push({
      id: `provider:${providerId}`,
      label: `Provider declaration ${providerId}`,
      type: "compute-provider",
      version: "manifest-v1",
      interfaces: [],
      dependencies: ["toce:policy"],
      metadata: {
        source: "TOCE manifest bridge",
        provider_id: providerId,
        evidence_status: "DECLARED_NOT_PROBED",
        runtime_status: "UNKNOWN",
        health_check_performed: false,
        analysis_status: "UNVERIFIED"
      }
    });
    edges.push({ from: `provider:${providerId}`, to: "toce:policy", interface: "policy.v1" });
  };

  graphNodes.push({
    id: "toce:policy",
    label: "TOCE execution policy",
    type: "execution-policy",
    version: "registry-policy",
    interfaces: ["policy.v1"],
    dependencies: [],
    metadata: {
      mode: String(policy.mode || "UNSPECIFIED"),
      dispatch_enabled: false,
      paid_execution_enabled: false,
      default_spend_limit: 0,
      analysis_status: "DECLARED"
    }
  });

  for (const [index, manifest] of nodes.entries()) {
    if (!isRecord(manifest)) throw new TypeError(`nodes[${index}] must be an object`);
    const nodeId = safeId(manifest.node_id, `nodes[${index}].node_id`);
    if (nodeIds.has(nodeId)) throw new Error(`Duplicate node manifest id: ${nodeId}`);
    nodeIds.add(nodeId);
    const providerId = safeId(manifest.provider_id, `nodes[${index}].provider_id`);
    const region = safeId(manifest.region, `nodes[${index}].region`);
    const capabilities = stringList(manifest.capabilities, `nodes[${index}].capabilities`);
    const dataClasses = stringList(manifest.accepted_data_classes, `nodes[${index}].accepted_data_classes`);
    addProvider(providerId);
    const id = `node:${nodeId}`;
    graphNodes.push({
      id,
      label: `Compute node declaration ${nodeId}`,
      type: "compute-node",
      version: String(manifest.schema_version || "unspecified"),
      interfaces: capabilities.map((capability) => `capability:${capability}`),
      dependencies: [`provider:${providerId}`],
      metadata: {
        source: "TOCE node manifest",
        manifest_version: String(manifest.schema_version || "unspecified"),
        region,
        accepted_data_classes: dataClasses,
        explicit_opt_in: manifest.explicit_opt_in === true,
        isolation_attested: manifest.isolation_attested === true,
        verification_status: String(manifest.verification_status || "UNSPECIFIED"),
        evidence_status: "DECLARED_NOT_PROBED",
        runtime_status: "UNKNOWN",
        health_check_performed: false,
        analysis_status: "UNVERIFIED"
      }
    });
    edges.push({ from: id, to: `provider:${providerId}`, interface: "provider.v1" });
  }

  for (const [index, manifest] of offers.entries()) {
    if (!isRecord(manifest)) throw new TypeError(`offers[${index}] must be an object`);
    const offerId = safeId(manifest.id, `offers[${index}].id`);
    if (offerIds.has(offerId)) throw new Error(`Duplicate offer manifest id: ${offerId}`);
    offerIds.add(offerId);
    const providerId = safeId(manifest.provider_id, `offers[${index}].provider_id`);
    const region = safeId(manifest.region, `offers[${index}].region`);
    const capabilities = stringList(manifest.capabilities, `offers[${index}].capabilities`);
    addProvider(providerId);
    const id = `offer:${offerId}`;
    graphNodes.push({
      id,
      label: `Compute offer declaration ${offerId}`,
      type: "compute-offer",
      version: String(manifest.schema_version || "unspecified"),
      interfaces: capabilities.map((capability) => `capability:${capability}`),
      dependencies: [`provider:${providerId}`],
      metadata: {
        source: "TOCE offer manifest",
        manifest_version: String(manifest.schema_version || "unspecified"),
        region,
        accepts_data_class: String(manifest.accepts_data_class || "UNSPECIFIED"),
        explicit_opt_in: manifest.explicit_opt_in === true,
        isolation_attested: manifest.isolation_attested === true,
        verification_status: String(manifest.verification_status || "UNSPECIFIED"),
        price_status: manifest.price_per_unit === null || manifest.price_per_unit === undefined ? "UNKNOWN" : "DECLARED",
        last_heartbeat_ms: manifest.last_heartbeat_ms ?? null,
        latency_ms: manifest.latency_ms ?? null,
        evidence_status: "DECLARED_NOT_PROBED",
        runtime_status: "UNKNOWN",
        health_check_performed: false,
        analysis_status: "UNVERIFIED"
      }
    });
    edges.push({ from: id, to: `provider:${providerId}`, interface: "provider.v1" });
  }

  return {
    project: String(project),
    nodes: graphNodes,
    edges,
    metadata: {
      source: "TOCE",
      target_contract: "OLAMAQ_SNAPSHOT_V0.6",
      analysis_status: "UNVERIFIED",
      runtime_probes_performed: false,
      provider_calls_performed: false,
      dispatch_performed: false,
      spend_authorized: false
    }
  };
}
