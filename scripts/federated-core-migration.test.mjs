import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const sql=await readFile(path.join(root,"app/migrations/0022_federated_core_registry.sql"),"utf8");

test("migration 0022 creates the FMCIA trust, runtime and audit tables",()=>{
 for(const table of [
  "federated_core_registry",
  "federated_core_trust_keys",
  "federated_core_instances",
  "federated_core_runtime_heartbeats",
  "federated_core_lifecycle_events",
  "federated_core_trust_key_events",
  "federated_core_message_audit"
 ]) assert.match(sql,new RegExp("CREATE TABLE IF NOT EXISTS "+table+"\\b"));
});

test("migration binds keys, instances and heartbeats to the same core identity",()=>{
 assert.match(sql,/UNIQUE\(key_id,core_key\)/);
 assert.match(sql,/FOREIGN KEY\(current_key_id,core_key\)/);
 assert.match(sql,/FOREIGN KEY\(instance_id,core_key\)/);
 assert.match(sql,/FOREIGN KEY\(key_id,core_key\)/);
});

test("migration keeps runtime records append-only and excludes secret payload storage",()=>{
 assert.match(sql,/prevent_federated_core_audit_mutation/);
 assert.match(sql,/BEFORE UPDATE OR DELETE ON federated_core_runtime_heartbeats/);
 assert.match(sql,/BEFORE UPDATE OR DELETE ON federated_core_lifecycle_events/);
 assert.match(sql,/BEFORE UPDATE OR DELETE ON federated_core_message_audit/);
 assert.match(sql,/BEFORE TRUNCATE ON federated_core_runtime_heartbeats/);
 assert.match(sql,/BEFORE TRUNCATE ON federated_core_lifecycle_events/);
 assert.match(sql,/BEFORE TRUNCATE ON federated_core_message_audit/);
 assert.match(sql,/federated_core_message_audit_idempotency_idx/);
 assert.match(sql,/operation<>'MUTATION' OR idempotency_key_sha256 IS NOT NULL/);
 assert.doesNotMatch(sql,/INSERT INTO federated_core_registry/i);
 assert.doesNotMatch(sql,/private_key|bearer_token|payload\s+JSONB/i);
});

test("migration never seeds active identities, trust keys or instances",()=>{
 assert.doesNotMatch(sql,/INSERT INTO federated_core_(registry|trust_keys|instances)/i);
 assert.match(sql,/lifecycle TEXT NOT NULL DEFAULT 'PROPOSED'/);
 assert.match(sql,/status TEXT NOT NULL DEFAULT 'ACTIVE'/);
 assert.match(sql,/lifecycle TEXT NOT NULL DEFAULT 'REGISTERED'/);
});
