# AQUARELLE Character Performance & Lip Sync

## Milestone: first neural lip-sync adapter

- Provider candidate: Hugging Face Space `henrybit/musetalk-1-5`, MuseTalk 1.5, Gradio ZeroGPU.
- The Space README documents image or video reference media plus driving audio, on-demand GPU allocation, and a first-run model download/cold start.
- AQUARELLE sends the selected image/video and dialogue audio only after an explicit consent checkbox.
- The browser calls Gradio endpoint `/generate` with the documented input order: audio, reference image/video, bbox shift, extra margin, parsing mode, left cheek width, right cheek width.
- The output is checked as a video file, previewed, and only imported into the active browser-local Media Vault after creator action.
- Latest scene video and dialogue WAV can be handed from the Scene Generation panel automatically; manual file selection is also supported.

## Boundaries and risk controls

- This is a public community Space, not TRAMPILLERA-owned compute. ZeroGPU queue, anonymous quotas, cold starts, and API schema can change.
- MuseTalk 1.5 generates a lip-synced video with the driving audio. It does not guarantee perfect identity preservation or accurate multi-speaker attribution.
- For a scene with several visible characters, process each speaking close-up separately or design the shots so the active speaker is the only clearly visible face. This adapter does not perform speaker-to-face diarization.
- Use front-facing faces with visible mouths. The upstream documentation notes first-frame parameter tuning, face-region limits, and potential quality trade-offs.
- No fallback mouth animation is used. Missing output, provider errors, or non-video output remain explicit failures.
- The upstream project describes code and model licensing as permissive, but dependencies and dataset/model provenance still require a separate review before commercial product use. Do not represent this adapter as commercially cleared.
- Media leaves the browser and is sent to Hugging Face only after explicit consent. Do not upload media without the necessary rights and permission.
- No paid API, provider token, Render secret, paid Render plan, database or additional service is introduced.

## Acceptance checks

1. Syntax-check `scene-generation-studio.js` and `character-performance-lipsync.js`.
2. Confirm the scene-generation module exposes the latest video and dialogue WAV handoff.
3. Verify the Gradio Space is running and exposes `/generate` with the expected seven inputs.
4. Run a short non-sensitive image + speech WAV test; verify returned output is a playable video with audible speech and visibly synchronized mouth movement.
5. Repeat with a short source video and check frame continuity, audio duration, and face identity.
6. Verify provider queue, GPU allocation, quota, schema, and network failures produce visible errors and no success placeholder.
7. Verify explicit consent is required and output is not imported until the user chooses to import it.
8. Test on the target low-memory PC; inference is remote, but browser upload, decoding and preview still consume local memory.
9. Complete dependency/license/provenance review before enabling commercial production use.
