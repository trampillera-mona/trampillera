# MAGOLAMAQ Research Lab — Experiment 001
## Character extraction benchmark record

**Status:** SOURCE REGISTERED / MODEL RUNS NOT YET PERFORMED  
**Date:** 2026-12-21  
**Asset ID:** MAGO-CHAR-TEST-001  
**Source:** User-provided image in the MAGOLAMAQ project conversation  
**Original file:** 1000020863.jpg  
**Dimensions:** 1536 × 864 px  
**Format:** JPEG, RGB  
**File size:** 138,486 bytes  
**SHA-256:** `de0ae8b76e922f1278d6eb675b13c8347f3669053917829f4ba4a5dc23e463d8`

The source image itself is not copied into this public repository. The hash and metadata identify the exact local test asset without publishing it.

## 1. Visual content and target

The image contains a stylized turquoise fantasy creature with an elephant-like trunk, large ears, horns/spikes, tail, four limbs, textured skin and clothing/armor. It is positioned in a stone hall with glowing floor markings and a luminous architectural background. A second, partially visible human figure appears on the left.

**Primary segmentation target:** the turquoise creature only.

**Explicit exclusions:** the human figure, stone architecture, floor, glowing runes/lines, torches, doorway and all other background elements.

## 2. Why this is a useful stress test

- Fine and irregular silhouette details: ear edges, horn tips, spikes, trunk tip, toes and tail.
- Similar material/lighting across adjacent regions.
- Contact with the floor and overlapping light effects.
- Complex background texture and illumination.
- Partial occlusion and nearby non-target person.
- Character anatomy is stylized and does not map cleanly to a standard human skeleton.

## 3. Required outputs per model

For each segmentation candidate:
1. raw binary or probability mask;
2. foreground RGBA PNG with alpha;
3. mask overlay on original;
4. provider/model/version and exact settings;
5. latency, errors, retries and cost if applicable.

For matting candidates:
1. alpha matte;
2. foreground RGBA;
3. edge crops at ears, horns, spikes, trunk, fingers/toes and tail;
4. note halos, holes, background leakage and lost details.

For background reconstruction:
1. transparent cutout (no reconstruction);
2. reconstructed background plate;
3. composite of original character over reconstructed plate;
4. clearly identify generated/inpainted pixels as estimates, not recovered ground truth.

## 4. Candidate prompts / instructions

Use the same semantic target and exclusions for all comparable systems.

**Text prompt (where supported):**
`the entire turquoise elephant-like fantasy creature in the foreground, including its trunk, both ears, all horns and spikes, tail, clothing, all four limbs, hands and feet; exclude the human figure and the entire environment`

**Positive visual prompt:** click inside the creature's torso.

**Additional positive points:** head, trunk, left ear, right ear, tail, one front limb and one rear limb, as needed by the interface.

**Negative points:** human clothing/legs on the left; stone floor; glowing blue floor markings; stone wall and doorway.

Do not assume all tools support the same prompt interface. Record the exact supported interaction and do not claim the inputs were identical if the APIs differ.

## 5. Review zones

- Z1: ear rims and thin ear silhouette;
- Z2: horn tips and small dorsal spikes;
- Z3: trunk tip and nostril region;
- Z4: fingers, toes and limb gaps;
- Z5: tail and tail spikes;
- Z6: clothing/armor boundary against body;
- Z7: feet and contact shadow against glowing floor;
- Z8: exclusion boundary against the human figure at left.

## 6. Acceptance notes

No model score has been assigned yet. No model has been run on this image by this record.

A mask is accepted only after visual review of the full image and all review zones. A transparent PNG being returned or decoded is not sufficient evidence of successful extraction.

A reconstructed background is judged separately from the foreground mask. Since the original background behind the creature is not visible, any filled region is an inferred reconstruction, not a factual recovery.

## 7. Next action

Run the same source through:
- SAM 3.1 candidate;
- SAM 2 candidate;
- at least two foreground matting candidates.

Save outputs privately, then complete the score sheet in the Research Lab protocol. Do not upload this source image to any third-party service until the user explicitly approves the provider and its data-handling terms.
