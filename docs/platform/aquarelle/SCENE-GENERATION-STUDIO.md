# AQUARELLE Scene Generation Studio

## First integrated milestone

- Image-to-video: Wan 2.2 Fast through the public Hugging Face Gradio Space `zerogpu-aoti/wan2-2-fp8da-aoti-faster`.
- Character voices: Kokoro TTS through the public Hugging Face Space `nxdev-org/tts`.
- The creator uploads a still image, writes a motion prompt, explicitly approves external processing, and submits a generation job from inside AQUARELLE.
- Character/narrator lines can use separate Kokoro voices; the studio synthesizes each line and assembles a mono WAV with short pauses.
- Generated video and WAV can be imported into the existing browser-local Media Vault.

## Honest boundaries

- Both engines are public community/hosted Spaces, not TRAMPILLERA-owned compute. Availability, anonymous quotas, cold starts and API schemas can change.
- The first milestone creates a video and a separate dialogue WAV. It does not claim automatic lip-sync or automatic final MP4 muxing.
- The Render server only proxies TTS audio; Wan inference is submitted from the browser to Gradio. Images and prompts are sent to Hugging Face only after the user's explicit checkbox approval.
- No paid API, provider key, Render secret, paid plan, database or additional service is required by this integration.
- A public provider can reject anonymous requests or change its endpoint. Such a failure must remain visible and must not be replaced with simulated success.

## Acceptance checks

1. `node --check app/public/aquarelle/scene-generation-studio.js`.
2. `node --check app/jarviser-architect-service/aquarelle-scene-studio-router.js`.
3. Confirm `/api/aquarelle/scene-studio/tts` rejects empty text, unsupported voice and invalid speed.
4. With a supported browser, submit a non-sensitive test image to Wan 2.2; verify returned media is video and imports into Media Vault.
5. Generate at least two dialogue lines with different voices; verify the combined WAV decodes and imports into Media Vault.
6. Verify public-provider outage, quota and authorization errors are visible without false completion states.
7. Test on the target low-memory PC before enabling larger images or long multi-scene jobs.
