# AQUARELLE Provider Research — 7 December 2026

## Purpose
Research corpus for JARVISER's provider evaluation. This is not a claim that any route is connected, available, tested, or unlimited. No accounts were created, no external jobs were submitted, no user media was uploaded, and no spending occurred.

## Hard policy
- Hugging Face, Spaces, ZeroGPU, Gradio-hosted HF demos, HF tokens and HF endpoints are excluded by the user's instruction.
- Free/self-hosted compute only by default. Paid APIs, rentals, card entry, top-ups and paid trials are disabled unless explicitly approved.
- Discovery is read-only. A provider is not verified until identity, capacity, input support, quota, license, and a real output artifact are checked.
- Never call a provider free/unlimited merely because it advertises a free tier.

## Video models
1. **Wan 2.2 TI2V-5B — first benchmark candidate.** Official repository supports text-image-to-video at 720p/24fps and documents a 24GB GPU minimum (e.g. RTX 4090). Wan 2.2 A14B I2V requires 80GB on the documented single-GPU path. The official repository lists ModelScope as a model download source, so a non-HF route is possible in principle. Verify exact model license before commercial deployment.
   - Official code and downloads: https://github.com/Wan-Video/Wan2.2
   - 5B 24GB requirement: https://github.com/Wan-Video/Wan2.2#run-text-image-to-video-generation
2. **HunyuanVideo-1.5 — BLOCKED under current policy.** The repo advertises 14GB minimum with offloading, but its official checkpoint guide explicitly requires Hugging Face CLI for the main DiT/VAE weights and a gated Hugging Face vision encoder. ModelScope hosts only a separate Glyph-SDXL component. Therefore it is not a compliant no-HF route and must not be selected by JARVISER.
   - Hardware requirements: https://github.com/Tencent-Hunyuan/HunyuanVideo-1.5
   - Checkpoint download instructions: https://github.com/Tencent-Hunyuan/HunyuanVideo-1.5/blob/main/checkpoints-download.md
3. **LTX-2.5 — technically attractive, presently blocked.** Supports native multi-shot audio-video generation, but published weights are hosted on Hugging Face. The user's explicit ban means it stays excluded unless Lightricks publishes a verified non-HF mirror. Code being Apache-2.0 does not make model weights Apache-2.0; model weights have a separate LTX-2.x Community License.
   - Code: https://github.com/Lightricks/LTX-2
   - Model card: https://huggingface.co/Lightricks/LTX-2.5

## Compute routes
- **Kaggle Notebooks:** official docs describe a free Tesla P100 GPU option; availability is limited and queueing occurs at busy times. A P100's 16GB is below Wan 2.2 TI2V-5B's documented 24GB minimum, so Kaggle is not the first Wan benchmark route. https://www.kaggle.com/docs/notebooks
- **Lightning AI — best no-card benchmark candidate:** its docs say 5 free credits are granted on registration (1 credit = $1); the additional 25 require adding a card. Published L4 price is $0.79/GPU-hour and its table says 31 L4 hours with up to 30 credits. Five credits therefore imply roughly 6.3 L4 GPU-hours before storage/other charges, not a promise of actual available GPU time. Check balance, price estimate and L4 availability before any launch; never add a card. https://lightning.ai/pricing ; https://platform.lightning.ai/studio
- **Google Colab Free:** GPU access is not guaranteed; limits and hardware availability fluctuate and are not published. Runtime can be up to 12 hours depending on availability and usage. Not unlimited. https://research.google.com/colaboratory/faq.html
- **TOCE:** preferred federated route only when registry reports verified identity, explicit owner opt-in, live capacity, modality support, and permitted price. Current AQUARELLE discovery has not confirmed an eligible node.
- **Modal / RunPod / Vast.ai:** paid infrastructure, not standing free unlimited options. Excluded from automatic free routing. Modal Starter compute credit is not free Model API usage. https://modal.com/pricing ; https://docs.runpod.io/
- **Cloudflare Workers AI:** do not assume video diffusion support or free quota; check live model catalogue and current plan.

## Speech, voices and music
- **OpenVoice V2:** official project states MIT license and multilingual speech / reference tone-color cloning. Candidate for a separate speech adapter, subject to checkpoint-source and voice-consent checks. https://github.com/myshell-ai/OpenVoice
- **Piper:** fast local CPU TTS; original rhasspy repository is archived and MIT-licensed. Individual voice models have their own licenses; inspect maintained successor and each voice. https://github.com/rhasspy/piper
- **Meta AudioCraft / MusicGen:** code MIT, but model weights CC-BY-NC-4.0. Exclude from commercial AQUARELLE generation unless rights change or legal approval is obtained. https://github.com/facebookresearch/audiocraft

## JARVISER evaluation procedure
1. Record official source and last-checked timestamp.
2. Identify exact model/version and modality (T2V/I2V/V2V/TTS/music/lip-sync).
3. Record weight location; reject HF-dependent routes under current policy.
4. Review code, weights, LoRAs, datasets, and voice assets licenses separately.
5. Record input constraints, duration, resolution, FPS, audio and reference support.
6. Record VRAM, RAM, storage, CUDA/runtime and quantization requirements.
7. Record account/card requirements, free credits, expiry, concurrency, queue, session cap and reset window.
8. Record privacy, retention, artifact visibility and upload permissions.
9. Perform read-only health check first; no job submission during discovery.
10. Only after explicit test approval, record request ID, runtime, hardware, settings, latency, artifact URL, SHA-256, FFprobe results, quota delta and actual cost.

### Ranking rules
- Hard reject HF dependency; paid-only route; incompatible license; unsupported modality; unverified identity; missing owner consent; no capacity evidence; unacceptable data policy.
- Prefer self-hostable weights with official non-HF mirror, no-card free compute, explicit I2V, low VRAM, repeatable runtime, clear license, downloadable artifact.
- Static catalog entries are never live capacity.
- If no route passes, return NO_VERIFIED_FREE_ROUTE; do not silently fall back to paid providers.

## Initial decision
**First proof:** Wan 2.2 TI2V-5B image-to-video, 5 seconds, on a verified Lightning AI L4 24GB instance only if the initial no-card free credit balance covers the estimate and the ModelScope download is confirmed. Official repo documents 24GB minimum, 720p/24fps, and ModelScope weights. The model card declares Apache-2.0; verify the downloaded artifact license and checksum. HunyuanVideo-1.5 is blocked by HF dependencies. Speech can be developed separately with OpenVoice/Piper. Longer films should be assembled from validated shots using FFmpeg; a 60-second result is a sequence of shots, not proof a single model can generate a coherent minute-long take.

## Current truth
This research does **not** establish an unlimited free video/audio provider. Kaggle P100 is underpowered for Wan 2.2; Colab has dynamic limits; Lightning offers a small no-card trial credit but GPU availability is not guaranteed; TOCE has no currently verified offer; hosted commercial APIs cost money. The first milestone is finding a legal, no-cost, real GPU slot—not enabling a speculative generator.

## Evidence correction — 7 December 2026
The official HunyuanVideo-1.5 checkpoint guide requires Hugging Face for primary weights and its vision encoder; it is therefore marked blocked, not a fallback. Lightning AI's official Studio docs confirm 5 signup credits at $1 each, with the additional 25 requiring a card. At the published L4 rate, the nominal initial-credit budget is approximately 6.3 GPU-hours before other charges, subject to current pricing and capacity. Kaggle's free P100 is not suitable for Wan 2.2 TI2V-5B's 24GB minimum.
