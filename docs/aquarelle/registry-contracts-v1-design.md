# AQUARELLE Registry Contracts — v1 Design Notes

Status: DESIGN ONLY — not yet applied to a database or runtime.

## Contract principles

- Model identity and weight-artifact identity are separate.
- Source verification, license verification, hardware compatibility, benchmark success and production approval are separate dimensions.
- A research lead is never a live compute offer.
- A benchmark is valid only when captured from an actual run with machine-readable settings and output evidence.
- No Hugging Face Hub, Spaces, ZeroGPU or HF inference endpoint may be recorded as an eligible source or execution route.
- Paid execution and third-party uploads require explicit per-operation authorization.
- Unknown values remain null/unknown; do not infer them.

## Model record

```json
{
  "schema": "aquarelle.model.v1",
  "model_id": "wan-2.2-ti2v-5b",
  "family": "Wan",
  "version": "2.2",
  "tasks": ["image_to_video", "text_to_video"],
  "source": {
    "repository_url": "https://github.com/Wan-Video/Wan2.2",
    "revision": null,
    "provenance_status": "source_verified"
  },
  "code_license": {
    "spdx": "Apache-2.0",
    "evidence_url": null,
    "status": "pending"
  },
  "weight_artifacts": [
    {
      "artifact_id": "wan-2.2-ti2v-5b-modelscope",
      "source_url": null,
      "revision": null,
      "sha256": null,
      "license_spdx": null,
      "license_evidence_url": null,
      "status": "research_lead",
      "hf_excluded": true
    }
  ],
  "capabilities": {
    "documented_tasks": [],
    "tested_tasks": [],
    "hardware_requirements": {
      "minimum_vram_gb": null,
      "recommended_vram_gb": null,
      "evidence_url": null
    },
    "inference_backends": []
  },
  "commercial_use": "unknown",
  "verification": {
    "source": "source_verified",
    "code_license": "pending",
    "weight_license": "unknown",
    "artifact_integrity": "unknown",
    "hardware": "unknown",
    "runtime": "not_tested",
    "production": "pending"
  },
  "dispatch_allowed": false,
  "spend_authorized": false,
  "last_checked_at": null
}
```

## Compute offer record

```json
{
  "schema": "aquarelle.compute-offer.v1",
  "offer_id": "toce-node-example",
  "provider_id": null,
  "node_id": null,
  "identity_status": "unverified",
  "owner_opt_in": false,
  "capacity_status": "unknown",
  "capabilities": [],
  "gpu_model": null,
  "vram_gb": null,
  "available_slots": null,
  "price": {
    "amount": null,
    "currency": "USD",
    "unit": "gpu_hour",
    "free_quota_remaining": null,
    "expires_at": null
  },
  "data_policy": {
    "external_upload_allowed": false,
    "retention_days": null
  },
  "evidence_refs": [],
  "dispatch_allowed": false,
  "last_heartbeat_at": null
}
```

## Benchmark record

```json
{
  "schema": "aquarelle.benchmark.v1",
  "benchmark_id": "uuid",
  "model_id": null,
  "weight_artifact_id": null,
  "runtime": null,
  "runtime_version": null,
  "provider_id": null,
  "node_id": null,
  "gpu_model": null,
  "vram_total_mb": null,
  "vram_peak_mb": null,
  "precision": null,
  "settings": {},
  "input_sha256": null,
  "output_sha256": null,
  "output_media": {
    "container": null,
    "video_codec": null,
    "width": null,
    "height": null,
    "fps": null,
    "duration_seconds": null,
    "audio_streams": []
  },
  "timing": {
    "queue_seconds": null,
    "execution_seconds": null,
    "total_seconds": null
  },
  "cost": {
    "estimated_usd": null,
    "actual_usd": null,
    "free_credit_consumed": null
  },
  "validation": {
    "ffprobe": "not_run",
    "decode_integrity": "not_run",
    "visual_quality": "not_reviewed",
    "audio_quality": "not_reviewed",
    "sync": "not_applicable"
  },
  "evidence_refs": [],
  "created_at": null
}
```

## Production asset record

```json
{
  "schema": "aquarelle.production-asset.v1",
  "job_id": "uuid",
  "shot_id": "uuid",
  "asset_id": "uuid",
  "model_id": null,
  "weight_artifact_id": null,
  "benchmark_id": null,
  "execution_provider": null,
  "node_id": null,
  "input_asset_refs": [],
  "generation_settings": {},
  "output_file_ref": null,
  "sha256": null,
  "media_probe": {
    "status": "not_run",
    "container": null,
    "video_streams": [],
    "audio_streams": [],
    "duration_seconds": null
  },
  "quality_review": {
    "visual": "not_reviewed",
    "audio": "not_reviewed",
    "continuity": "not_reviewed",
    "lip_sync": "not_applicable"
  },
  "rights_review": "pending",
  "estimated_cost_usd": null,
  "actual_cost_usd": null,
  "validation_status": "pending",
  "vault_status": "quarantined"
}
```

## State vocabulary

- Model provenance: `discovered`, `source_verified`, `source_unverified`.
- License: `verified`, `pending`, `restricted`, `unknown`.
- Artifact integrity: `verified`, `pending`, `mismatch`, `unknown`.
- Runtime: `not_tested`, `passed`, `failed`.
- Production approval: `pending`, `approved`, `blocked`.
- Media validation: `not_run`, `passed`, `failed`, `quarantined`.

## Database boundary

The eventual AQUARELLE persistence adapter must target a dedicated, explicitly approved database/schema boundary. Do not apply these contracts to the shared `trampillera-db` merely because a PostgreSQL instance exists. The existing shared database has unrelated product schemas and a Free-plan expiry date; isolation and lifecycle must be settled first.
