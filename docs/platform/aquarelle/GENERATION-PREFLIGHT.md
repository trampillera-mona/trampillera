# AQUARELLE Generation Preflight — First Image and Video Test

**Status:** BLOCKED — provider configuration absent in Render  
**Target service:** `atelje-gea-jarviser` (`srv-dc8mo22fngtc739h1u60`)  
**Runtime:** Render Free, Frankfurt  
**Public studio:** https://atelje-gea-jarviser.onrender.com/aquarelle/

## Current verified state

The browser UI and server-side Replicate adapter are present in the active AQUARELLE source branch. The Render service is configured to deploy from `feat/aquarelle-louis-atelje-integration`, with automatic deploy disabled.

A read-only Render environment audit returned:

`keys: []`

Therefore the service has none of the generation variables below configured. The image and video engine status should remain NOT CONFIGURED. No generation request has been sent and no provider charge has been incurred by this preflight.

## Configuration checklist

The owner must set these values directly in the Render Dashboard. Never send provider secrets through chat, Git, source files, browser storage or screenshots.

| Variable | Required value |
|---|---|
| `AQUARELLE_REPLICATE_API_TOKEN` | Replicate API token |
| `AQUARELLE_GENERATION_ACCESS_TOKEN` | A separate strong studio access token |
| `AQUARELLE_IMAGE_MODEL` | Verified Replicate image model identifier in `owner/model-name` form |
| `AQUARELLE_VIDEO_MODEL` | Verified Replicate video model identifier in `owner/model-name` form |

Optional:

| Variable | Purpose |
|---|---|
| `AQUARELLE_IMAGE_INPUT_JSON` | Valid model-specific image input fields, excluding the prompt field |
| `AQUARELLE_VIDEO_INPUT_JSON` | Valid model-specific video input fields, excluding the prompt field |

## Before the first paid request

For each selected model, verify directly from its current provider model page:

- exact owner/model identifier and availability;
- current pricing and billing unit (per output, per second, per megapixel, per run or other);
- supported image/video dimensions, aspect ratios and duration;
- required and optional input fields;
- output MIME type and maximum output size;
- queue/cold-start expectations and cancellation behavior;
- commercial-use and generated-output terms;
- content restrictions and data retention terms.

The current app's external-processing checkbox is not a price confirmation. Do not use it as a substitute for reading the model's price. The first test must be one manually authorized request, with the expected maximum cost understood in advance.

## First image test

1. Configure the four required environment variables in Render.
2. Add the model's exact input JSON only if required by its current schema.
3. Save variables and manually deploy the intended Git commit.
4. Open the studio and refresh Generation Studio engine status.
5. Confirm the image engine reports CONNECTED with the expected model identifier.
6. Use a non-sensitive, rights-cleared prompt.
7. Confirm external processing approval and submit exactly one image job.
8. Verify prediction ID, terminal provider status, output URL host, content type, byte size and playable/displayable result.
9. Import into the active project's local Media Vault.
10. Refresh the page and verify the imported asset remains available in that browser.

## First video test

Repeat the same gates for the video model. Start with the lowest-cost supported duration and conservative resolution. Confirm that the model accepts the UI's aspect-ratio and duration fields; model-specific schemas differ. Verify the downloaded file is a playable video before importing.

## Known limitations that remain after the first successful generation

- The job ledger is process-local and can be lost on Render restart.
- The generated file is stored in browser IndexedDB only after explicit import.
- No cloud asset library or cross-device sync exists.
- No automatic cost quote or per-job spend cap exists in the current adapter.
- No durable render queue or media post-processing worker exists.
- Generated media is not automatically placed on the editing timeline.
- Image-to-video source upload is not yet implemented as a distinct consent and rights workflow.

## Rollback and isolation

Only deploy to `atelje-gea-jarviser`. Keep auto-deploy off. Do not alter the main `trampillera` service, `atelje-gea-showcase`, database services or unrelated Render resources. The Git branch and PR are the rollback checkpoint. No production media or project data should be deleted as part of this test.
