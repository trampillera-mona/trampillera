# MAGOLAMAQ Hybrid Computing Lab v0.2 — Cinema & Stereo

Browser-local experimental image, stereo, video and procedural audio prototype.

## Implemented
- Local image import (JPG, PNG, WebP) and procedural demo scene.
- Classic 2D, red/cyan anaglyph, side-by-side and heuristic depth visualization.
- 2.5D camera motion: orbit, dolly, pendulum and ambient breath.
- Adjustable parallax, focus, motion, speed and render scale.
- Canvas frame capture through MediaRecorder where supported.
- Original procedural stereo audio bed using Web Audio oscillators (ambient, pulse, drone).
- Combined canvas video and generated audio tracks in one MediaRecorder stream.
- 10-second minimum export option at 24 or 30 fps; 12 and 15 second options.
- Browser-local audit log and export metadata.

## Important limitations
- Depth is a heuristic based on luminance, local contrast and radial position. It is NOT AI depth estimation and can produce incorrect geometry.
- 2.5D is image warping/parallax, not full 3D reconstruction.
- Audio is synthesized tonal ambience, not speech, Foley, licensed music or a full multitrack DAW.
- Export depends on browser support for MediaRecorder, canvas.captureStream, Web Audio and combined MediaStream tracks. Android browsers vary. MP4 is selected only if natively supported; otherwise WebM is expected.
- The export runs in real time. A slow device may render longer than the nominal clip duration or drop frames.
- No server-side rendering, GPU compute claim, neural model, ProRes, OpenEXR or DCP encoder is included.
- Device profile values are browser hints, not a full hardware benchmark.
- Not an emulator of original SETUN hardware.

## Verification
Static JavaScript syntax checks and repository-level smoke tests should be performed before deployment. A real audiovisual export must be tested in the target browser: open the page, load demo, keep generated sound enabled, export 10 seconds, play the result and confirm both duration and audible track. A successful deployment alone does not prove successful media export.

## Architecture
Browser Canvas 2D -> heuristic depth buffer -> camera/parallax compositor -> canvas capture stream.
Web Audio API -> generated oscillators -> audio MediaStream track.
Combined audio/video tracks -> MediaRecorder -> downloadable WebM/MP4 where supported.
