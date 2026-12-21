# MAGOLAMAQ — Provider & Runtime Selection Matrix
## Research addendum for MAGO-CHAR-TEST-001

**Date:** 2026-12-21  
**Status:** RESEARCHED / NOT CONNECTED / NO USER IMAGE UPLOAD PERFORMED

## 1. Findings from primary documentation

### Meta SAM 3.1 — hosted segmentation candidate
- Meta documents text-concept prompts and object prompts (points, boxes, masks).
- It returns object boxes and pixel masks; it can track objects across video frames.
- Published list price: USD 2.50 per 1,000 image segmentations and USD 0.20 per 1,000 video frames. Video requests are billed for at least 50 frames.
- Hosted API endpoint and authentication are required.
- Meta states Standard Services prompts/responses are not used to train Meta Models. Zero Data Retention is available only to qualified accounts. Partner access is subject to partner terms.
- Decision: best hosted candidate for the semantic "select the entire turquoise creature" test, subject to explicit approval of provider, account mode, retention and upload.

Sources:
- https://dev.meta.ai/docs/sam/overview
- https://dev.meta.ai/docs/sam/segmenting
- https://dev.meta.ai/docs/pricing-rate-limits
- https://enterprise.atmeta.com/muse-models/
- https://dev.meta.ai/legal/terms-of-service

### Meta SAM 2 — local/self-hosted segmentation baseline
- Official repository provides inference code, checkpoints and image/video examples.
- Repository states SAM 2 code, demo and checkpoints are Apache 2.0; third-party font/emoji assets have separate terms.
- Requires Python 3.10+, PyTorch 2.5.1+ and torchvision 0.20.1+ according to current repository setup notes.
- Decision: preferred first local/private segmentation baseline if suitable GPU compute is available. Validate exact checkpoint and dependency versions before deployment.

Source:
- https://github.com/facebookresearch/sam2

### BiRefNet — matting/foreground baseline
- Official repository provides model variants and inference routes.
- Repository author states released code and weights are MIT licensed for commercial use; the exact checkpoint/revision and notices must still be pinned and reviewed.
- This is a foreground/matting candidate, not semantic multi-object tracking and not a character rig.
- Decision: include a pinned general-use checkpoint as a separate alpha/foreground baseline. Do not treat it as a substitute for SAM object selection.

Sources:
- https://github.com/ZhengPeng7/BiRefNet
- https://github.com/ZhengPeng7/BiRefNet/issues/316

### BiRefNet-V2 — promising, but checkpoint suitability matters
- Repository describes higher-resolution and faster inference variants, and separate dataset/license notes.
- The repository warns that its current V2 release is the academic side of the work; general-use weights for background removal/matting are not yet the same thing as the benchmark-specific weights.
- Some checkpoints include a DINOv3 backbone and therefore carry its additional license terms.
- Decision: do not put V2 into the production shortlist until a general-use checkpoint and all checkpoint/backbone terms are explicitly confirmed.

Sources:
- https://github.com/ZhengPeng7/BiRefNet-V2
- https://huggingface.co/ZhengPeng7/BiRefNet-V2-DIS5K

### BRIA RMBG 3.0 — premium matting candidate
- Bria's current self-host guide says RMBG 3.0 is quality-first, particularly for hair, fur, transparent objects and fine detail.
- Guide specifies 32 GB+ NVIDIA GPU memory, Python 3.11/3.12 and an active RMBG 3.0 self-hosted license.
- RMBG 2.0 is positioned as faster and suitable for smaller GPUs; its license is separate.
- Hugging Face RMBG 3.0 weights are CC BY-NC 4.0; commercial use requires a separate agreement or an appropriately licensed hosted API.
- Decision: retain as a quality benchmark only if cost/licensing and GPU capacity are approved. Not the first low-cost local deployment choice.

Sources:
- https://docs.bria.ai/self-hosted/rmbg-3
- https://huggingface.co/briaai/RMBG-3.0

## 2. Recommended experiment order

1. **Private/local first:** run SAM 2 on a private GPU worker using the user's exact source asset. No Render Free inference.
2. **Foreground alpha:** run a pinned BiRefNet general-use checkpoint on the same image. Store alpha and RGBA separately.
3. **Hosted comparison only after approval:** send the image to Meta SAM 3.1 only after user approves Meta as provider and confirms Standard vs ZDR account mode.
4. **Premium comparison only after approval:** evaluate BRIA RMBG 3.0 only after license and compute costs are accepted.
5. **Background reconstruction:** separate experiment; never label generated/inpainted pixels as recovered original background.
6. **Character animation:** do not begin rigging until mask quality is accepted and the character's parts/occlusions have a documented plan.

## 3. Preliminary decision

- Primary private segmentation baseline: SAM 2.
- Primary hosted semantic segmentation comparator: SAM 3.1, approval required.
- Foreground/matting baseline: BiRefNet general-use checkpoint, exact revision pinned.
- Premium matting comparator: BRIA RMBG 3.0, license and 32 GB+ GPU required.
- BiRefNet-V2: hold pending a suitable general-use checkpoint and complete license review.

## 4. No false claims

No inference was run as part of this research addendum. No mask, alpha matte, cutout, reconstructed background or video has been generated. The user's uploaded image has not been sent to Meta, Bria, fal, Hugging Face, or any other external provider.

A provider's published feature list and pricing are research evidence, not a test result on MAGO-CHAR-TEST-001.
