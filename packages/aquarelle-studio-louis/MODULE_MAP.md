# Module map — AQUARELLE STUDIO / LOUIS

| Production area | Included source / evidence | Verification boundary |
|---|---|---|
| Studio shell | `source/app/public/aquarelle/index.html` | UI presence only |
| Generation | `generation-studio.js`, `generation-combination-engine.js`, generation router | Provider execution requires a real local adapter test |
| Scenes & storyboard | `scene-generation-studio.js`, scene router, scene studio docs | Validate scene persistence and continuity |
| Video & timeline | `video-studio.js` | Does not certify MP4 render/mix |
| Characters | `character-dna.js`, `character-performance-lipsync.js` | Appearance controls and lip-sync require media-level tests |
| Media library | `media-vault.js`, `workspace-manager.js`, repository | Verify persistence, import/export and recovery |
| Resource exchange | `resource-exchange.html`, registry schemas | Contract/UI presence; no settlement or payment claim |
| JARVISER integration | generation, scene and Cloudflare image routers | Router source does not prove live orchestration |
| LOUIS | product passport and director specification | Direction policy; not autonomous execution proof |
| Visual continuity | Character DNA + scene/production specifications | Requires cross-shot consistency evaluation |
| Production intelligence | product spec, pipeline and feature-status docs | Analytics only where source and tests demonstrate it |
| Deliver / render | pipeline and roadmap documentation | FFmpeg render worker and actual exports remain release gates unless tested |

## Required production sequence
1. Inspect local OLAMAQ node capabilities (CPU, RAM, GPU, storage, codecs).
2. Wire JARVISER CORE with explicit permissions and a local-only provider allowlist.
3. Implement and test FFmpeg/FFprobe render worker and queue.
4. Test video mixer, audio mix, export and recovery with sample media.
5. Test Image→Video using a configured local model/runtime.
6. Test Video→Long Video with continuity and resource-budget controls.
7. Run end-to-end acceptance tests and record hashes, logs, model/runtime versions and output artifacts.

Never mark a capability VERIFIED based solely on a UI control, adapter file, mock, simulation or documentation.
