# AQUARELLE — Babylon.js Engine Lab

## Purpose
An isolated browser-based evaluation of Babylon.js alongside the existing Three.js Cathedral Scene. This is an experiment, not a replacement and not a production engine decision.

## Included
- Babylon.js browser engine with WebGL capability reporting.
- Procedural stage, camera, lighting, PBR materials, and animated primitives.
- Model-library controls for sample GLB/glTF assets hosted by the Babylon.js asset library.
- Runtime status and visible load errors instead of a silent loading state.
- Camera reset, wireframe inspection, and animation pause/resume.

## Asset notes
The Babylon.js Asset Librarian documents a public library of meshes, environments, textures, materials, particles, and sounds under CC0. The model list in this lab is a small evaluation subset. Large models can take time to download; mobile bandwidth and GPU memory should be considered.

Sketchfab is a separate optional source. Its downloadable assets have model-specific licenses and attribution requirements; the Download API requires end-user authentication. Do not treat every Sketchfab model as unrestricted or automatically downloadable.

## Boundaries
- No paid provider, API key, account connection, upload, or external generation call.
- No change to the existing Cathedral Scene.
- No production deployment from this branch.
- External CDN and asset-host availability are dependencies; this is not an offline/self-contained build.

## Evaluation checklist
1. Verify the page initializes on desktop and a lower-powered Android device.
2. Verify the procedural scene appears before any model is selected.
3. Load at least two small/medium assets and inspect camera framing, materials, textures, and animation.
4. Record load duration, model size, memory/thermal behavior, and errors.
5. Compare interaction, mobile performance, import behavior, and developer ergonomics with the existing Three.js scene.
6. Decide only after measured results whether Babylon.js should serve as a secondary viewer, asset inspection tool, or a production component.

## Current verification
Repository checks validate the inline JavaScript syntax and expected page controls. They do not prove browser WebGL rendering or remote asset availability; those require a real browser/device run.
