# PLANET ORCHESTRATOR — Planet Forge

**TRAMPILLERA MEDIA · JARVISER ECOSYSTEM**

A standalone planetary modelling laboratory prototype. It is designed as an engine-independent workbench with future adapters for Unity, Unreal Engine, Godot and standalone workflows.

## Prototype capabilities
- Procedural 3D spherical world preview (Three.js).
- Planet classes: terrestrial, ocean, desert, ice, volcanic and stylized gas giant.
- Editable design parameters: radius index, water coverage, atmosphere density, mean temperature, terrain roughness, axial tilt and rotation speed.
- Four workflow modes: Assembler, Disassembler, Iterator and Orchestrator.
- Visual layer toggles, deterministic session seed, randomized variants.
- Neutral JSON export/import for model snapshots.

## Open
Serve this directory from any static web server and open `index.html`. The preview loads Three.js from jsDelivr, so an internet connection is required for the 3D module.

## Interchange direction
The JSON envelope uses `format: planet-orchestrator/1.0` and a `parameters` object. This is the beginning of a neutral model contract, not yet a complete production schema.

Planned adapter targets:
- Unity: ScriptableObject / Mesh / Terrain import-export package.
- Unreal Engine: Data Assets / Procedural Mesh / Landscape bridge.
- Godot: Resource / ArrayMesh / scene bridge.
- Standalone: glTF plus the neutral JSON manifest.

## Architecture principles
1. Core model schema must not depend on a game engine.
2. Engine adapters translate the neutral schema; they do not own the source of truth.
3. Import is schema-checked; unsupported inputs are rejected rather than silently accepted.
4. Generated parameters are exploratory design values. The prototype does not claim astrophysical validation.
5. No remote writes, deployment actions or external account access are performed by the browser prototype.

## Current status
**Prototype / visual sandbox.** Native engine packaging, physical simulation, geological history, climate solvers, biomes, moons, rings, orbital mechanics, collaboration and JARVISER integration remain future modules.
