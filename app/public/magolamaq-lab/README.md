# MAGOLAMAQ Studio — Windowed Production Workspace

Browser-local experimental film and digital-world production workspace.

## Workspace windows
- Media Bin: import JPG, PNG and WebP images, switch back to the procedural demo scene.
- Scene Monitor: live canvas preview with Classic 2D, Anaglyph, Side-by-Side and heuristic Depth modes.
- Transport: play, pause, stop, return to start, frame-step, fullscreen monitor and timecode.
- Edit Timeline: 10-second sequence with video and procedural-audio lanes; scrub by moving the timeline control.
- Scene Inspector: camera path, motion amplitude/speed, parallax, focus plane and render quality.
- Audio Deck: independently play/stop generated stereo ambience; choose ambient, pulse or drone and adjust master level.
- Render & Playback: render a 10/12/15-second clip at 24/30 fps, monitor progress, play the output and download the file.
- Production Log: local operational events and render outcomes.

## Current engine
- Browser Canvas 2D compositing and heuristic depth buffer.
- 2.5D camera motion: orbit, dolly, pendulum and ambient breath.
- Procedural stereo audio generated through Web Audio oscillators.
- Canvas capture + Web Audio MediaStream + MediaRecorder export where browser APIs support it.
- No backend media processing is required; Render serves the static studio files.

## Limitations — stated explicitly
- Depth is a heuristic based on luminance, local contrast and radial position. It is NOT AI depth estimation.
- 2.5D is image warping/parallax, not full 3D reconstruction.
- Audio is synthesized tonal ambience, not speech, Foley, licensed music or a full multitrack DAW.
- Export depends on MediaRecorder, canvas.captureStream, Web Audio and combined MediaStream track support. Android browser support varies.
- Export is performed in real time. A slower device can take longer or drop frames.
- No server-side rendering, neural model, GPU compute claim, ProRes, OpenEXR or DCP encoder is included.
- Device profile values are browser hints, not a full hardware benchmark.
- This is not an emulator of original SETUN hardware.

## Verification
- JavaScript syntax is checked before deployment.
- HTML IDs are checked against JavaScript selectors.
- A successful deployment does NOT prove browser playback or media export. Test in the target browser: load a scene, play the audio deck, render a 10-second clip, play the output, and confirm that video and sound are present.
