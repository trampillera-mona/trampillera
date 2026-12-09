const TABLES = Object.freeze({
  models: {
    table: "model_registry",
    key: "model_id",
    columns: ["model_id", "schema_version", "record", "commercial_use", "source_status", "production_status", "dispatch_allowed", "spend_authorized"]
  },
  artifacts: {
    table: "weight_artifacts",
    key: "artifact_id",
    columns: ["artifact_id", "model_id", "source_url", "source_revision", "sha256", "license_status", "artifact_status", "hf_excluded", "evidence"]
  },
  computeOffers: {
    table: "compute_offers",
    key: "offer_id",
    columns: ["offer_id", "provider_id", "node_id", "owner_opt_in", "identity_status", "capacity_status", "heartbeat_at", "gpu_model", "vram_mb", "slots_total", "slots_available", "price_per_hour", "currency", "free_quota_seconds", "data_policy", "dispatch_allowed", "evidence_refs"]
  },
  benchmarks: {
    table: "benchmarks",
    key: "benchmark_id",
    columns: ["benchmark_id", "model_id", "artifact_id", "provider_id", "node_id", "runtime", "runtime_version", "gpu_model", "vram_total_mb", "vram_peak_mb", "input_sha256", "output_sha256", "metrics", "validation", "actual_cost_usd", "evidence_refs"]
  },
  jobs: {
    table: "generation_jobs",
    key: "job_id",
    columns: ["job_id", "idempotency_key", "model_id", "task_type", "status", "route_snapshot", "input_manifest", "retry_of", "estimated_cost_usd", "actual_cost_usd", "spend_authorized", "approval_ref", "approval_expires_at", "external_dispatch_started"]
  },
  assets: {
    table: "production_assets",
    key: "asset_id",
    columns: ["asset_id", "job_id", "shot_id", "asset_type", "storage_ref", "sha256", "media_probe", "ffprobe_pass", "decode_integrity_pass", "rights_status", "quality_review_status", "continuity_review_status", "vault_status", "verified_at"]
  },
  evidence: {
    table: "registry_evidence",
    key: "evidence_id",
    columns: ["evidence_id", "entity_type", "entity_id", "evidence_type", "source_url", "captured_at", "content_sha256", "verification_status", "notes"]
  },
  auditEvents: {
    table: "audit_events",
    key: "event_id",
    columns: ["event_id", "actor_type", "actor_ref", "event_type", "entity_type", "entity_id", "correlation_id", "payload", "occurred_at"]
  }
});

const IDENTIFIER = /^[a-z_][a-z0-9_]*$/;

function configError(message) {
  return new Error(`AQUARELLE repository is unavailable: ${message}`);
}

function tableSpec(name) {
  const spec = TABLES[name];
  if (!spec) throw new TypeError(`Unknown AQUARELLE repository collection: ${name}`);
  return spec;
}

function checkedColumns(spec, values, { allowKey = true } = {}) {
  if (!values || typeof values !== "object" || Array.isArray(values)) {
    throw new TypeError("Repository values must be a plain object");
  }
  const entries = Object.entries(values);
  if (!entries.length) throw new TypeError("At least one field is required");
  for (const [column] of entries) {
    if (!IDENTIFIER.test(column) || !spec.columns.includes(column) || (!allowKey && column === spec.key)) {
      throw new TypeError(`Unsupported repository field: ${column}`);
    }
  }
  return entries;
}

function createBoundRepository(queryable) {
  return Object.freeze({
    async findById(collection, id) {
      const spec = tableSpec(collection);
      if (id === undefined || id === null || id === "") throw new TypeError("A record identifier is required");
      const result = await queryable.query(
        `SELECT * FROM aquarelle.${spec.table} WHERE ${spec.key} = $1 LIMIT 1`,
        [id]
      );
      return result.rows[0] ?? null;
    },

    async list(collection, options = {}) {
      const spec = tableSpec(collection);
      const limit = options.limit ?? 50;
      if (!Number.isInteger(limit) || limit < 1 || limit > 200) {
        throw new RangeError("Repository list limit must be an integer from 1 to 200");
      }
      const orderBy = options.orderBy ?? spec.key;
      if (!IDENTIFIER.test(orderBy) || !spec.columns.includes(orderBy)) {
        throw new TypeError("Unsupported repository sort field");
      }
      const direction = String(options.direction ?? "desc").toLowerCase();
      if (!["asc", "desc"].includes(direction)) throw new TypeError("Sort direction must be asc or desc");
      const result = await queryable.query(
        `SELECT * FROM aquarelle.${spec.table} ORDER BY ${orderBy} ${direction.toUpperCase()} LIMIT $1`,
        [limit]
      );
      return result.rows;
    },

    async create(collection, values) {
      const spec = tableSpec(collection);
      const entries = checkedColumns(spec, values);
      const columns = entries.map(([key]) => key);
      const placeholders = entries.map((_, index) => `$${index + 1}`);
      const result = await queryable.query(
        `INSERT INTO aquarelle.${spec.table} (${columns.join(", ")}) VALUES (${placeholders.join(", ")}) RETURNING *`,
        entries.map(([, value]) => value)
      );
      return result.rows[0] ?? null;
    },

    async update(collection, id, values) {
      const spec = tableSpec(collection);
      if (id === undefined || id === null || id === "") throw new TypeError("A record identifier is required");
      const entries = checkedColumns(spec, values, { allowKey: false });
      const assignments = entries.map(([column], index) => `${column} = $${index + 1}`);
      const result = await queryable.query(
        `UPDATE aquarelle.${spec.table} SET ${assignments.join(", ")} WHERE ${spec.key} = $${entries.length + 1} RETURNING *`,
        [...entries.map(([, value]) => value), id]
      );
      return result.rows[0] ?? null;
    }
  });
}

/**
 * Construct a repository only after the caller has completed the explicit,
 * read-only database identity preflight. No pool is created or connected here.
 */
export function createAquarelleRepository({ pool, databaseVerified = false } = {}) {
  if (!pool || typeof pool.query !== "function" || typeof pool.connect !== "function") {
    throw configError("a configured PostgreSQL pool is required");
  }
  if (databaseVerified !== true) {
    throw configError("verifyAquarelleDatabase must pass before repository access");
  }

  const base = createBoundRepository(pool);
  return Object.freeze({
    ...base,
    async withTransaction(work) {
      if (typeof work !== "function") throw new TypeError("Transaction callback is required");
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const result = await work(createBoundRepository(client));
        await client.query("COMMIT");
        return result;
      } catch (error) {
        try { await client.query("ROLLBACK"); } catch { /* preserve original failure */ }
        throw error;
      } finally {
        client.release();
      }
    }
  });
}

export const AQUARELLE_REPOSITORY_COLLECTIONS = Object.freeze(Object.keys(TABLES));
