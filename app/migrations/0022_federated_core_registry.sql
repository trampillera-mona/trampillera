-- 0022: FMCIA registry, trust, runtime heartbeat and audit foundations.
-- Schema only: no core identities, keys, instances or workers are seeded or activated.
-- Public keys may be stored; private keys, bearer tokens and heartbeat payloads are never stored.

CREATE TABLE IF NOT EXISTS federated_core_registry (
  core_key TEXT PRIMARY KEY CHECK (core_key ~ '^[a-z][a-z0-9]*(\.[a-z0-9-]+)+$'),
  core_name TEXT NOT NULL CHECK (length(btrim(core_name)) BETWEEN 1 AND 160),
  core_type TEXT NOT NULL CHECK (core_type IN ('COORDINATION','INTELLIGENCE','EXECUTION','VERIFICATION','SECURITY','DOMAIN')),
  owner TEXT NOT NULL CHECK (length(btrim(owner)) BETWEEN 1 AND 160),
  manifest_version TEXT NOT NULL CHECK (length(btrim(manifest_version)) BETWEEN 1 AND 40),
  manifest_checksum TEXT NOT NULL CHECK (manifest_checksum ~ '^[a-f0-9]{64}$'),
  manifest JSONB NOT NULL CHECK (jsonb_typeof(manifest)='object'),
  lifecycle TEXT NOT NULL DEFAULT 'PROPOSED'
    CHECK (lifecycle IN ('PROPOSED','REGISTERED','CONFIGURED','ENABLED','HEALTHY','DEGRADED','FAILED','DISABLED','RETIRED')),
  registered_by TEXT,
  approved_by TEXT,
  approval_ref TEXT,
  retired_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK ((lifecycle='RETIRED')=(retired_at IS NOT NULL)),
  CHECK ((
    manifest->>'apiVersion'='trampillera.io/core/v1' AND
    manifest->'metadata'->>'key'=core_key AND
    manifest->'metadata'->>'name'=core_name AND
    manifest->'metadata'->>'version'=manifest_version AND
    manifest->'metadata'->>'owner'=owner AND
    manifest->'metadata'->>'coreType'=core_type AND
    manifest->'spec'->>'lifecycle'='PROPOSED'
  ) IS TRUE)
);
CREATE INDEX IF NOT EXISTS federated_core_registry_lifecycle_idx
  ON federated_core_registry(lifecycle,core_type,core_key);

CREATE TABLE IF NOT EXISTS federated_core_trust_keys (
  key_id TEXT PRIMARY KEY CHECK (length(btrim(key_id)) BETWEEN 3 AND 128),
  core_key TEXT NOT NULL REFERENCES federated_core_registry(core_key) ON DELETE RESTRICT,
  issuer_id TEXT NOT NULL CHECK (length(btrim(issuer_id)) BETWEEN 3 AND 128),
  algorithm TEXT NOT NULL DEFAULT 'Ed25519' CHECK (algorithm='Ed25519'),
  public_key_pem TEXT NOT NULL CHECK (length(public_key_pem) BETWEEN 80 AND 500),
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE','REVOKED','EXPIRED')),
  allowed_environments TEXT[] NOT NULL CHECK (
    cardinality(allowed_environments)>0 AND
    allowed_environments <@ ARRAY['LOCAL','EDGE','STAGING','PRODUCTION']::TEXT[]
  ),
  capabilities TEXT[] NOT NULL CHECK (cardinality(capabilities)>0),
  valid_from TIMESTAMPTZ NOT NULL,
  valid_until TIMESTAMPTZ NOT NULL,
  approved_by TEXT NOT NULL CHECK (length(btrim(approved_by)) BETWEEN 1 AND 128),
  approval_ref TEXT NOT NULL CHECK (length(btrim(approval_ref)) BETWEEN 4 AND 128),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  revoked_at TIMESTAMPTZ,
  revoked_by TEXT,
  CHECK (valid_until>valid_from),
  CHECK ((status='REVOKED')=(revoked_at IS NOT NULL)),
  CHECK ((status='REVOKED')=(revoked_by IS NOT NULL)),
  UNIQUE(key_id,core_key)
);
CREATE INDEX IF NOT EXISTS federated_core_trust_keys_core_status_idx
  ON federated_core_trust_keys(core_key,status,valid_until);

CREATE TABLE IF NOT EXISTS federated_core_instances (
  instance_id TEXT PRIMARY KEY CHECK (instance_id ~ '^[A-Za-z0-9][A-Za-z0-9._:-]{7,127}$'),
  core_key TEXT NOT NULL REFERENCES federated_core_registry(core_key) ON DELETE RESTRICT,
  runtime_version TEXT NOT NULL CHECK (length(btrim(runtime_version)) BETWEEN 1 AND 40),
  environment TEXT NOT NULL CHECK (environment IN ('LOCAL','EDGE','STAGING','PRODUCTION')),
  current_key_id TEXT,
  lifecycle TEXT NOT NULL DEFAULT 'REGISTERED'
    CHECK (lifecycle IN ('REGISTERED','CONFIGURED','ENABLED','HEALTHY','DEGRADED','FAILED','DISABLED','RETIRED')),
  last_sequence BIGINT NOT NULL DEFAULT 0 CHECK (last_sequence>=0),
  last_observed_at TIMESTAMPTZ,
  valid_until TIMESTAMPTZ,
  health_status TEXT NOT NULL DEFAULT 'UNKNOWN' CHECK (health_status IN ('PASS','DEGRADED','FAIL','UNKNOWN')),
  active_jobs INTEGER NOT NULL DEFAULT 0 CHECK (active_jobs>=0),
  max_concurrent_jobs INTEGER NOT NULL DEFAULT 1 CHECK (max_concurrent_jobs>=1),
  registered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  revoked_at TIMESTAMPTZ,
  CHECK (active_jobs<=max_concurrent_jobs),
  FOREIGN KEY(current_key_id,core_key) REFERENCES federated_core_trust_keys(key_id,core_key) ON DELETE RESTRICT,
  UNIQUE(instance_id,core_key)
);
CREATE INDEX IF NOT EXISTS federated_core_instances_core_lifecycle_idx
  ON federated_core_instances(core_key,lifecycle,environment);

CREATE TABLE IF NOT EXISTS federated_core_runtime_heartbeats (
  id BIGSERIAL PRIMARY KEY,
  instance_id TEXT NOT NULL,
  core_key TEXT NOT NULL REFERENCES federated_core_registry(core_key) ON DELETE RESTRICT,
  key_id TEXT NOT NULL,
  sequence BIGINT NOT NULL CHECK (sequence>0),
  lifecycle TEXT NOT NULL CHECK (lifecycle IN ('ENABLED','HEALTHY','DEGRADED','FAILED','DISABLED')),
  health_status TEXT NOT NULL CHECK (health_status IN ('PASS','DEGRADED','FAIL','UNKNOWN')),
  observed_at TIMESTAMPTZ NOT NULL,
  valid_until TIMESTAMPTZ NOT NULL,
  signature TEXT NOT NULL CHECK (signature ~ '^[A-Za-z0-9_-]{86}$'),
  payload_sha256 TEXT NOT NULL CHECK (payload_sha256 ~ '^[a-f0-9]{64}$'),
  received_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(instance_id,sequence),
  FOREIGN KEY(instance_id,core_key) REFERENCES federated_core_instances(instance_id,core_key) ON DELETE RESTRICT,
  FOREIGN KEY(key_id,core_key) REFERENCES federated_core_trust_keys(key_id,core_key) ON DELETE RESTRICT,
  CHECK (valid_until>observed_at)
);
CREATE INDEX IF NOT EXISTS federated_core_runtime_heartbeats_latest_idx
  ON federated_core_runtime_heartbeats(instance_id,sequence DESC);

CREATE TABLE IF NOT EXISTS federated_core_lifecycle_events (
  id BIGSERIAL PRIMARY KEY,
  core_key TEXT NOT NULL REFERENCES federated_core_registry(core_key) ON DELETE RESTRICT,
  from_state TEXT CHECK (from_state IS NULL OR from_state IN ('PROPOSED','REGISTERED','CONFIGURED','ENABLED','HEALTHY','DEGRADED','FAILED','DISABLED','RETIRED')),
  to_state TEXT NOT NULL CHECK (to_state IN ('PROPOSED','REGISTERED','CONFIGURED','ENABLED','HEALTHY','DEGRADED','FAILED','DISABLED','RETIRED')),
  actor_kind TEXT NOT NULL CHECK (actor_kind IN ('OPERATOR','SYSTEM_HEALTH_MONITOR','SERVICE','CORE_INSTANCE')),
  actor_id TEXT NOT NULL CHECK (length(btrim(actor_id)) BETWEEN 1 AND 128),
  approval_ref TEXT,
  attestation_verified BOOLEAN NOT NULL DEFAULT FALSE,
  reason TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (actor_kind<>'OPERATOR' OR (approval_ref IS NOT NULL AND length(btrim(approval_ref))>=4)),
  CHECK (from_state IS NULL OR from_state<>to_state),
  CHECK ((from_state IS NULL AND to_state='PROPOSED') OR (from_state IS NOT NULL AND to_state<>'PROPOSED')),
  CHECK (to_state NOT IN ('HEALTHY','DEGRADED','FAILED') OR (actor_kind='SYSTEM_HEALTH_MONITOR' AND attestation_verified=TRUE)),
  CHECK (actor_kind<>'CORE_INSTANCE')
);
CREATE INDEX IF NOT EXISTS federated_core_lifecycle_events_core_idx
  ON federated_core_lifecycle_events(core_key,created_at DESC);

CREATE TABLE IF NOT EXISTS federated_core_trust_key_events (
  id BIGSERIAL PRIMARY KEY,
  key_id TEXT NOT NULL REFERENCES federated_core_trust_keys(key_id) ON DELETE RESTRICT,
  event_type TEXT NOT NULL CHECK (event_type IN ('CREATED','ROTATED','REVOKED','EXPIRED')),
  actor_id TEXT NOT NULL CHECK (length(btrim(actor_id)) BETWEEN 1 AND 128),
  approval_ref TEXT NOT NULL CHECK (length(btrim(approval_ref)) BETWEEN 4 AND 128),
  details JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(details)='object'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS federated_core_trust_key_events_key_idx
  ON federated_core_trust_key_events(key_id,created_at DESC);

CREATE TABLE IF NOT EXISTS federated_core_message_audit (
  id BIGSERIAL PRIMARY KEY,
  correlation_id TEXT NOT NULL CHECK (correlation_id ~ '^[A-Za-z0-9][A-Za-z0-9._:-]{7,127}$'),
  sender_core_key TEXT NOT NULL REFERENCES federated_core_registry(core_key) ON DELETE RESTRICT,
  target_core_key TEXT NOT NULL REFERENCES federated_core_registry(core_key) ON DELETE RESTRICT,
  capability TEXT NOT NULL CHECK (capability ~ '^[a-z][a-z0-9]*(\.[a-z0-9-]+)+$'),
  operation TEXT NOT NULL CHECK (operation IN ('READ','PLAN','MUTATION')),
  data_classification TEXT NOT NULL CHECK (data_classification IN ('PUBLIC','INTERNAL','CONFIDENTIAL','RESTRICTED')),
  decision TEXT NOT NULL CHECK (decision IN ('AUTHORIZED_FOR_RECEIVER_REVIEW','DENIED','EXPIRED','REPLAYED')),
  reason TEXT NOT NULL DEFAULT '',
  idempotency_key_sha256 TEXT CHECK (idempotency_key_sha256 IS NULL OR idempotency_key_sha256 ~ '^[a-f0-9]{64}$'),
  payload_sha256 TEXT CHECK (payload_sha256 IS NULL OR payload_sha256 ~ '^[a-f0-9]{64}
  ON federated_core_message_audit(correlation_id,created_at);
CREATE INDEX IF NOT EXISTS federated_core_message_audit_sender_idx
  ON federated_core_message_audit(sender_core_key,created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS federated_core_message_audit_idempotency_idx
  ON federated_core_message_audit(sender_core_key,target_core_key,capability,idempotency_key_sha256)
  WHERE idempotency_key_sha256 IS NOT NULL AND decision='AUTHORIZED_FOR_RECEIVER_REVIEW';

-- Append-only evidence and audit records. Corrections are new events, never edits.
CREATE OR REPLACE FUNCTION prevent_federated_core_audit_mutation()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'FMCIA audit records are append-only: % on % is prohibited', TG_OP, TG_TABLE_NAME;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS federated_core_heartbeats_append_only ON federated_core_runtime_heartbeats;
CREATE TRIGGER federated_core_heartbeats_append_only
  BEFORE UPDATE OR DELETE ON federated_core_runtime_heartbeats
  FOR EACH ROW EXECUTE FUNCTION prevent_federated_core_audit_mutation();
CREATE TRIGGER federated_core_runtime_heartbeats_truncate_append_only
  BEFORE TRUNCATE ON federated_core_runtime_heartbeats
  FOR EACH STATEMENT EXECUTE FUNCTION prevent_federated_core_audit_mutation();

DROP TRIGGER IF EXISTS federated_core_lifecycle_append_only ON federated_core_lifecycle_events;
CREATE TRIGGER federated_core_lifecycle_append_only
  BEFORE UPDATE OR DELETE ON federated_core_lifecycle_events
  FOR EACH ROW EXECUTE FUNCTION prevent_federated_core_audit_mutation();
CREATE TRIGGER federated_core_lifecycle_events_truncate_append_only
  BEFORE TRUNCATE ON federated_core_lifecycle_events
  FOR EACH STATEMENT EXECUTE FUNCTION prevent_federated_core_audit_mutation();

DROP TRIGGER IF EXISTS federated_core_trust_events_append_only ON federated_core_trust_key_events;
CREATE TRIGGER federated_core_trust_events_append_only
  BEFORE UPDATE OR DELETE ON federated_core_trust_key_events
  FOR EACH ROW EXECUTE FUNCTION prevent_federated_core_audit_mutation();
CREATE TRIGGER federated_core_trust_key_events_truncate_append_only
  BEFORE TRUNCATE ON federated_core_trust_key_events
  FOR EACH STATEMENT EXECUTE FUNCTION prevent_federated_core_audit_mutation();

DROP TRIGGER IF EXISTS federated_core_message_audit_append_only ON federated_core_message_audit;
CREATE TRIGGER federated_core_message_audit_append_only
  BEFORE UPDATE OR DELETE ON federated_core_message_audit
  FOR EACH ROW EXECUTE FUNCTION prevent_federated_core_audit_mutation();
CREATE TRIGGER federated_core_message_audit_truncate_append_only
  BEFORE TRUNCATE ON federated_core_message_audit
  FOR EACH STATEMENT EXECUTE FUNCTION prevent_federated_core_audit_mutation();
),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (operation<>'MUTATION' OR idempotency_key_sha256 IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS federated_core_message_audit_correlation_idx
  ON federated_core_message_audit(correlation_id,created_at);
CREATE INDEX IF NOT EXISTS federated_core_message_audit_sender_idx
  ON federated_core_message_audit(sender_core_key,created_at DESC);

-- Append-only evidence and audit records. Corrections are new events, never edits.
CREATE OR REPLACE FUNCTION prevent_federated_core_audit_mutation()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'FMCIA audit records are append-only: % on % is prohibited', TG_OP, TG_TABLE_NAME;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS federated_core_heartbeats_append_only ON federated_core_runtime_heartbeats;
CREATE TRIGGER federated_core_heartbeats_append_only
  BEFORE UPDATE OR DELETE ON federated_core_runtime_heartbeats
  FOR EACH ROW EXECUTE FUNCTION prevent_federated_core_audit_mutation();

DROP TRIGGER IF EXISTS federated_core_lifecycle_append_only ON federated_core_lifecycle_events;
CREATE TRIGGER federated_core_lifecycle_append_only
  BEFORE UPDATE OR DELETE ON federated_core_lifecycle_events
  FOR EACH ROW EXECUTE FUNCTION prevent_federated_core_audit_mutation();

DROP TRIGGER IF EXISTS federated_core_trust_events_append_only ON federated_core_trust_key_events;
CREATE TRIGGER federated_core_trust_events_append_only
  BEFORE UPDATE OR DELETE ON federated_core_trust_key_events
  FOR EACH ROW EXECUTE FUNCTION prevent_federated_core_audit_mutation();

DROP TRIGGER IF EXISTS federated_core_message_audit_append_only ON federated_core_message_audit;
CREATE TRIGGER federated_core_message_audit_append_only
  BEFORE UPDATE OR DELETE ON federated_core_message_audit
  FOR EACH ROW EXECUTE FUNCTION prevent_federated_core_audit_mutation();
),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (operation<>'MUTATION' OR idempotency_key_sha256 IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS federated_core_message_audit_correlation_idx
  ON federated_core_message_audit(correlation_id,created_at);
CREATE INDEX IF NOT EXISTS federated_core_message_audit_sender_idx
  ON federated_core_message_audit(sender_core_key,created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS federated_core_message_audit_idempotency_idx
  ON federated_core_message_audit(sender_core_key,target_core_key,capability,idempotency_key_sha256)
  WHERE idempotency_key_sha256 IS NOT NULL AND decision='AUTHORIZED_FOR_RECEIVER_REVIEW';

-- Append-only evidence and audit records. Corrections are new events, never edits.
CREATE OR REPLACE FUNCTION prevent_federated_core_audit_mutation()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'FMCIA audit records are append-only: % on % is prohibited', TG_OP, TG_TABLE_NAME;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS federated_core_heartbeats_append_only ON federated_core_runtime_heartbeats;
CREATE TRIGGER federated_core_heartbeats_append_only
  BEFORE UPDATE OR DELETE ON federated_core_runtime_heartbeats
  FOR EACH ROW EXECUTE FUNCTION prevent_federated_core_audit_mutation();
CREATE TRIGGER federated_core_runtime_heartbeats_truncate_append_only
  BEFORE TRUNCATE ON federated_core_runtime_heartbeats
  FOR EACH STATEMENT EXECUTE FUNCTION prevent_federated_core_audit_mutation();

DROP TRIGGER IF EXISTS federated_core_lifecycle_append_only ON federated_core_lifecycle_events;
CREATE TRIGGER federated_core_lifecycle_append_only
  BEFORE UPDATE OR DELETE ON federated_core_lifecycle_events
  FOR EACH ROW EXECUTE FUNCTION prevent_federated_core_audit_mutation();
CREATE TRIGGER federated_core_lifecycle_events_truncate_append_only
  BEFORE TRUNCATE ON federated_core_lifecycle_events
  FOR EACH STATEMENT EXECUTE FUNCTION prevent_federated_core_audit_mutation();

DROP TRIGGER IF EXISTS federated_core_trust_events_append_only ON federated_core_trust_key_events;
CREATE TRIGGER federated_core_trust_events_append_only
  BEFORE UPDATE OR DELETE ON federated_core_trust_key_events
  FOR EACH ROW EXECUTE FUNCTION prevent_federated_core_audit_mutation();
CREATE TRIGGER federated_core_trust_key_events_truncate_append_only
  BEFORE TRUNCATE ON federated_core_trust_key_events
  FOR EACH STATEMENT EXECUTE FUNCTION prevent_federated_core_audit_mutation();

DROP TRIGGER IF EXISTS federated_core_message_audit_append_only ON federated_core_message_audit;
CREATE TRIGGER federated_core_message_audit_append_only
  BEFORE UPDATE OR DELETE ON federated_core_message_audit
  FOR EACH ROW EXECUTE FUNCTION prevent_federated_core_audit_mutation();
CREATE TRIGGER federated_core_message_audit_truncate_append_only
  BEFORE TRUNCATE ON federated_core_message_audit
  FOR EACH STATEMENT EXECUTE FUNCTION prevent_federated_core_audit_mutation();
),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (operation<>'MUTATION' OR idempotency_key_sha256 IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS federated_core_message_audit_correlation_idx
  ON federated_core_message_audit(correlation_id,created_at);
CREATE INDEX IF NOT EXISTS federated_core_message_audit_sender_idx
  ON federated_core_message_audit(sender_core_key,created_at DESC);

-- Append-only evidence and audit records. Corrections are new events, never edits.
CREATE OR REPLACE FUNCTION prevent_federated_core_audit_mutation()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'FMCIA audit records are append-only: % on % is prohibited', TG_OP, TG_TABLE_NAME;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS federated_core_heartbeats_append_only ON federated_core_runtime_heartbeats;
CREATE TRIGGER federated_core_heartbeats_append_only
  BEFORE UPDATE OR DELETE ON federated_core_runtime_heartbeats
  FOR EACH ROW EXECUTE FUNCTION prevent_federated_core_audit_mutation();

DROP TRIGGER IF EXISTS federated_core_lifecycle_append_only ON federated_core_lifecycle_events;
CREATE TRIGGER federated_core_lifecycle_append_only
  BEFORE UPDATE OR DELETE ON federated_core_lifecycle_events
  FOR EACH ROW EXECUTE FUNCTION prevent_federated_core_audit_mutation();

DROP TRIGGER IF EXISTS federated_core_trust_events_append_only ON federated_core_trust_key_events;
CREATE TRIGGER federated_core_trust_events_append_only
  BEFORE UPDATE OR DELETE ON federated_core_trust_key_events
  FOR EACH ROW EXECUTE FUNCTION prevent_federated_core_audit_mutation();

DROP TRIGGER IF EXISTS federated_core_message_audit_append_only ON federated_core_message_audit;
CREATE TRIGGER federated_core_message_audit_append_only
  BEFORE UPDATE OR DELETE ON federated_core_message_audit
  FOR EACH ROW EXECUTE FUNCTION prevent_federated_core_audit_mutation();
