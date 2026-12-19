const FABRIC_FLAGS = Object.freeze([
  "JARVISER_FABRIC_ENABLED",
  "FABRIC_REGISTRY_ENABLED",
  "FABRIC_COLLECTOR_ENABLED",
  "FABRIC_CONTEXT_ENABLED",
  "FABRIC_VERIFICATION_ENABLED",
  "FABRIC_DISTRIBUTION_ENABLED",
  "FABRIC_WRITE_ENABLED",
  "FABRIC_EXTERNAL_ACTIONS_ENABLED"
]);

const MODULES = Object.freeze([
  "SOURCE_REGISTRY", "CONNECTOR_MANAGER", "UNIVERSAL_COLLECTOR",
  "NORMALIZATION_ENGINE", "CONTEXT_ENGINE", "SOURCE_INTELLIGENCE",
  "VERIFICATION_ENGINE", "PRIORITY_ENGINE",
  "DEDUPLICATION_ENTITY_RESOLUTION", "KNOWLEDGE_STORE",
  "AUDIT_TRACE", "DISTRIBUTION_API"
]);

const enabled = value => String(value || "").trim().toLowerCase() === "true";

export function createInformationFabric(env = process.env) {
  const flags = Object.fromEntries(FABRIC_FLAGS.map(key => [key, enabled(env[key])]));
  const active = flags.JARVISER_FABRIC_ENABLED;
  const writeEnabled = flags.FABRIC_WRITE_ENABLED;
  const externalActionsEnabled = flags.FABRIC_EXTERNAL_ACTIONS_ENABLED;
  return Object.freeze({
    getStatus(evidence = {}) {
      return Object.freeze({
        component: "JARVISER_INFORMATION_FABRIC",
        role: "INTERNAL_INFORMATION_LAYER",
        status: active ? "CONFIGURED_NOT_PROBED" : "DISABLED",
        operating_mode: "READ_ONLY",
        observed_at: new Date().toISOString(),
        modules: MODULES.map(name => ({ name, status: active ? "NOT_IMPLEMENTED" : "DISABLED" })),
        flags: { ...flags },
        capabilities: {
          source_connections: false,
          collection: false,
          persistence: false,
          distribution: false,
          writes: writeEnabled,
          external_actions: externalActionsEnabled,
          human_approval_required: true
        },
        evidence: {
          sources_registered: Number(evidence.sources_registered || 0),
          connectors_probed: Number(evidence.connectors_probed || 0),
          records_collected: Number(evidence.records_collected || 0),
          verified_records: Number(evidence.verified_records || 0),
          persistence: evidence.persistence || "NOT_CONNECTED"
        },
        warning: "A configured flag is not proof of an operational connector or verified information."
      });
    }
  });
}

export const INFORMATION_FABRIC_MODULES = MODULES;
export const INFORMATION_FABRIC_FLAGS = FABRIC_FLAGS;
