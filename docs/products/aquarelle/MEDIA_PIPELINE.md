# AQUARELLE STUDIO — Media Pipeline and Converter Requirements

## 1. Purpose
Provide genuine, repeatable media inspection, conversion, rendering and validation. This pipeline is separate from browser recording and AI generation.

## 2. Tools
- FFprobe: inspect container, streams, codecs, dimensions, frame rate, duration, channels, sample rate and metadata.
- FFmpeg: remux, transcode, filter, scale, resample, encode GIF, extract thumbnails and process audio.
- Worker queue: execute long-running operations outside normal web requests.
- Persistent object storage: retain source and validated outputs.
- Validation stage: probe and decode output before marking a job successful.

Record tool versions and build configuration in deployment metadata.

## 3. Input handling
Enforce upload size and duration limits. Inspect actual content; do not trust filename extension or browser MIME alone. Generate safe internal filenames. Reject malformed or unsupported inputs. Process untrusted media in a restricted worker with CPU, memory, disk and wall-clock limits. Preserve the original source. Record checksum and detected metadata.

## 4. Conversion modes
**Remux:** change the container while copying streams, only if the target container supports existing codecs and stream layout. No re-encoding occurs.

**Transcode:** decode and re-encode streams to a compatible target codec/container profile. Expose quality, resolution, frame rate and audio options only when implemented.

**Animated GIF:** create animation with explicit frame rate, dimensions, duration and palette strategy. Validate multiple frames and meaningful duration. A still image renamed with a GIF suffix is not an animated conversion.

## 5. Target formats

| Target | Container | Candidate codecs | Notes |
|---|---|---|---|
| MP4 | MP4 | H.264/H.265 where supported; AAC audio | Broad compatibility; profile must specify pixel format |
| MOV | QuickTime MOV | ProRes/H.264/H.265 where supported; PCM/AAC | Workflow compatibility varies |
| GIF | GIF | Palette-based animation | No audio; validate frame count and duration |
| AVI | AVI | MPEG-4/MJPEG and configured codecs; MP3/PCM audio | Legacy container; explicit profiles required |
| WebM | WebM | VP8/VP9/AV1 where built; Opus/Vorbis | Web-oriented |
| MP3 | MP3 audio | MP3 | Audio-only |
| WAV | WAV audio | PCM | Audio-only |

These are candidate profiles, not a guarantee every codec exists in every build. The actual supported matrix must be derived from the deployed FFmpeg build and tested.

## 6. Job lifecycle
RECEIVED → INSPECTING → QUEUED → RUNNING → FINALIZING → VERIFYING → SUCCEEDED.
Failure states: REJECTED, FAILED, CANCELLED, RETRY_WAIT.

Persist input asset ID, target profile, FFmpeg version, worker attempt, timestamps, exit status, stderr summary, output asset ID and validation report.

## 7. Validation
- Output exists and is non-empty.
- FFprobe detects expected container and streams.
- Expected video/audio streams are present.
- Dimensions, duration and frame rate meet profile tolerance.
- GIF has multiple frames when animation was requested.
- FFmpeg decode test succeeds.
- Output checksum is stored.
- Output can be downloaded by its authorized owner.

A zero exit code alone is insufficient to claim a valid output.

## 8. UI requirements
Show source and target format, supported profiles derived from worker capability, remux/transcode distinction, supported quality options, truthful job status, cancellation/retry where supported, download only after validation and diagnostic errors without secrets.

## 9. Browser MediaRecorder boundary
MediaRecorder may be used for browser capture/recording where supported by the browser and selected MIME type. It must not be presented as a universal file converter. Never change an extension without converting or remuxing the underlying media.

## 10. Acceptance tests
Maintain small licensed fixtures for each supported input/profile pair. Test MP4 transcode/remux, MOV to MP4, MP4 to MOV, video to multi-frame GIF, supported source to AVI, audio to MP3/WAV, unsupported codec rejection, corrupt input rejection, cancellation/retry, output download and owner isolation. Record FFmpeg version, profile ID, probe summary and validation result.


## Browser-local import and preview layer (implemented in source, 2026-12-07)
The AQUARELLE page now includes a browser-local media vault in `app/public/aquarelle/media-vault.js`:
- IndexedDB stores imported image, video and audio Blobs in `aquarelle-media-v1`.
- Each imported file is associated with the currently active local project.
- Image Studio renders image previews; Video Studio renders native video players; Asset Library lists all imported media and supports removal.
- Maximum individual file size is 200 MB. Browser codec support determines whether a video can play.
- This is local browser storage, not cloud storage. It does not sync across devices, survive browser site-data deletion, or create a server-side backup.
- AI image/video generation is a separate integration and is not activated by this import feature.

Acceptance tests still required on the deployed site: import a JPEG/PNG, import an MP4 with a supported codec, navigate away and back, reload the page, confirm previews remain, switch projects and confirm project scoping, remove an asset, and test a file over the size limit. Record browser/device and actual result before marking WORKING/VERIFIED.
