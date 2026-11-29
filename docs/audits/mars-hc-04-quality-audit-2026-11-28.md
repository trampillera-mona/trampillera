# MARS-HC-04 / THE BELL JAR — Quality and Integrity Audit

**Audit date:** 2026-11-28  
**Repository:** `trampillera-mona/trampillera`  
**Working branch:** `audit/mars-hc-04-quality-hardening`  
**Base branch:** `feat/origami-maps-planner-foundation`  
**Scope:** uploaded Advanced, Photoreal, DeepSeek and Gemini materials; current MARS-HC-04 page, SVG library, media manifest, provenance registry, integrity tooling and automated tests.

## Executive summary

The current Git implementation is a sound fictional tabletop foundation, but its media integration and release evidence needed stronger separation of source data, UI state and verification claims. The most important correction is to make the JSON media manifest the single source of truth instead of maintaining a second copy of all seven media-layer records inside the page script.

The uploaded photoreal package contains one useful exterior establishing image, not seven distinct scene illustrations. It must not be mapped to seven different drawing categories.

## Source review

### Uploaded Advanced HTML and DeepSeek HTML

The HTML in `mars-bell-jar-advanced (1).zip` and `deepseek_html_20261128_eb9ba7 (1).html` are byte-identical (SHA-256: `36a1b8317c21a48dbd4833de4bb14870e4fe2eac2c5eba0968b2194971979d60`).

Findings:
- The page contains abbreviated digest strings with ellipses and a separate full-length digest-like value. These are not evidence of a digest calculated from the actual delivered files.
- It displays a green `VERIFIED` status and a Creative Commons license label without a corresponding verification or rights record in the supplied material. Neither claim should be copied into the product.
- The `LIVE FEED · 60 FPS` treatment is a UI state, while the supplied implementation uses a timer-driven canvas animation rather than a connected live video source.
- The playlist timer and track labels are presentation logic, not evidence of hosted or licensed video.
- The page uses many inline event handlers and direct `innerHTML` rendering. The code is syntactically valid, but this pattern increases maintenance and content-injection risk as the data model grows.
- The page contains three canvas surfaces and a large amount of UI code, but does not provide verifiable source media for the seven distinct scenes it describes.

### Uploaded Photoreal package

- The seven PNG files are 1280×720.
- `scene-01-exterior-hq.png`, `scene-02.png`, `scene-04.png`, `scene-05.png`, `scene-06.png` and `scene-07.png` are byte-for-byte identical.
- `scene-03.png` is only a minor visual variant of that same exterior view.
- Therefore, this package currently supports one exterior establishing visual, not separate cutaway, airlock, residential, greenhouse, medical and paper-model scenes.
- The exterior render is visually useful as a hero/cover candidate. Its authorship, generation provenance and usage rights are not established by the package itself; those fields must remain unverified until documented.

### Uploaded Gemini HTML

- The file contains inline event-handler attributes but no JavaScript block.
- Controls that depend on those handlers cannot be considered functional based on this file alone.
- It is a visual/code reference, not a complete working implementation.

## Current Git findings

1. The settlement page duplicated the seven media records already held in `media/mars-hc-04-media-layers.json`. The two sources could drift independently.
2. The Visual Explorer had Escape and arrow-key handling but no focus trap, no explicit inert/hidden state management and incomplete focus restoration semantics.
3. The first three SVGs did not embed their registered asset IDs in their source metadata, unlike the later four.
4. The integrity tool generates SHA-256 digests from registered files. Its output is explicitly an integrity manifest, not a digital signature or ownership proof. The repository check script currently invokes `--write`; a release process must preserve and review the generated manifest rather than treating generation as verification.
5. The current product correctly states that video sources are not connected and that the settlement is a fictional concept, not an engineering specification. These boundaries must remain visible.

## Changes made in this audit branch

- Refactored Visual Explorer initialization to fetch and validate the existing JSON media manifest.
- Removed the duplicate in-page media-layer data model.
- Added validation for required layer fields, safe SVG basenames and unique asset/media/connector IDs.
- Kept manifest content in text-only DOM sinks (`textContent` and text nodes), not HTML string injection.
- Added explicit modal `aria-hidden` and `inert` state, keyboard focus trapping, Escape close, arrow navigation and focus restoration.
- Added a clear fallback message when the manifest cannot be loaded; the source SVG links remain available.
- Embedded the registered IDs in the first three SVG source files for consistent asset identity.
- Added automated tests for manifest-driven loading, manifest validation, modal keyboard accessibility and unique identifiers.

## Open items — deliberately not represented as completed

- Import the one distinct exterior render into the repository after source/rights metadata is confirmed and a binary asset upload is available. Do not register the six duplicate/near-duplicate files as separate scene assets.
- Produce genuinely distinct visual assets for the cutaway, airlock, residential interior, greenhouse, medical/technical area and paper model.
- Add a formal JSON Schema for the media manifest and validate it in CI.
- Establish a reviewed baseline SHA-256 release manifest and verify deployed bytes independently.
- Add browser-level tests for modal focus, mobile layout, print output and asset-load failure.
- Connect real video playlists only after actual licensed/approved video sources and provider URLs exist.
- Consider a Content Security Policy and move remaining inline page styling/scripts into versioned static assets as a separate hardening change.

## Verification boundary

The branch changes are Git edits. They are not a production release. Browser-level visual QA and the full repository test suite must pass before merge/deploy. No C2PA credential, legal ownership status, live video stream or engineering certification is claimed by this audit.
