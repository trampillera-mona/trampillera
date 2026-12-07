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
2. **HunyuanVideo-1.5 — second benchmark candidate.** Official repository documents a minimum 14GB NVIDIA GPU with model offloading; 480p I2V and step-distilled options are available. Tencent Hunyuan Community License applies. Verify the actual checkpoint source can be obtained without HF and record all license conditions.
   - Official repository: https://github.com/Tencent-Hunyuan/HunyuanVideo-1.5
   - Hardware requirements: https://github.com/Tencent-Hunyuan/HunyuanVideo-1.5#system-requirements
3. **LTX-2.5 — technically attractive, presently blocked.** Supports native multi-shot audio-video generation, but published weights are hosted on Hugging Face. The user's explicit ban means it stays excluded unless Lightricks publishes a verified non-HF mirror. Code being Apache-2.0 does not make model weights Apache-2.0; model weights have a separate LTX-2.x Community License.
   - Code: https://github.com/Lightricks/LTX-2
   - Model card: https://huggingface.co/Lightricks/LTX-2.5

## Compute routes
- **Kaggle Notebooks:** official docs describe a free Tesla P100 GPU option; availability is limited and queueing occurs at busy times. Controlled benchmarks, not always-on production. https://www.kaggle.com/docs/notebooks
- **Lightning AI:** advertises up to 30 free credits / up to 80 interruptible GPU hours. The page says 5 free credits on registration; additional 25 require adding a card. Do not add a card or buy credits. https://lightning.ai/pricing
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
**First proof:** Wan 2.2 TI2V-5B image-to-video, 5–10 seconds, only if JARVISER finds a verified 24GB+ free GPU allocation and ModelScope weight download is confirmed. If not, evaluate HunyuanVideo-1.5 480p I2V at 14GB after verifying a non-HF checkpoint source. Speech can be developed separately with OpenVoice/Piper. Longer films should be assembled from validated shots using FFmpeg; a 60-second result is a sequence of shots, not proof a single model can generate a coherent minute-long take.

## Current truth
This research does **not** establish an unlimited free video/audio provider. Kaggle, Colab and Lightning have constraints; TOCE has no currently verified offer; hosted commercial APIs cost money. The first milestone is finding a legal, no-cost, real GPU slot—not enabling a speculative generator.