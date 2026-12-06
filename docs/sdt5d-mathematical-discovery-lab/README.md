# SDT5D Mathematical Discovery Lab

**TRAMPILLERA MEDIA · JARVISER / OLAMAQ / RIMA**  
**Status:** research scaffold v0.1 — not a validated mathematical result  
**Branch:** `feat/sdt5d-math-discovery-lab`

## Mission

Build a reproducible research workspace for studying high-dimensional topology and formal mathematical claims. The first benchmark is the December 4, 2026 OpenAI release concerning exotic smooth four-spheres and the smooth four-dimensional Poincaré conjecture.

The lab must distinguish:
- source statements from our interpretations;
- published arguments from independently reproduced computations;
- computational evidence from mathematical proof;
- formalized statements from proofs actually checked by a proof assistant;
- verified results, open questions, failed attempts, and unverified claims.

**No simulated success. Only reproducible, attributable results.**

## First benchmark: exotic smooth four-spheres

### Research question

Can the constructions and key obstructions in the OpenAI manuscripts be independently reconstructed, and can the formal Lean artifact be built and checked from a clean environment?

The claim under study is that there exist smooth homotopy four-spheres that are homeomorphic, but not diffeomorphic, to the standard four-sphere. The release describes two approaches, including Khovanov-homological methods and nonabelian monopole methods.

This repository does not assume the claim is correct. Independent mathematical review remains necessary.

### Primary source set

1. OpenAI math repository: https://github.com/openai/math
2. Release history: https://github.com/openai/math/blob/main/history.md
3. Lead Khovanov manuscript: https://github.com/openai/math/tree/main/preprints/Exotic-four-spheres-detected-by-Khovanov-homology-December-4-2026
4. Lean scope note: https://github.com/openai/math/blob/main/lean/docs/381.md
5. Nature report (December 5, 2026): https://www.nature.com/articles/d41586-026-03994-0

Source material is external and may change. Record the exact commit SHA, file checksum, retrieval date, and version for every imported artifact. Do not copy large third-party manuscripts into this repository without checking their license and attribution requirements.

## Research pipeline

`SOURCE_REGISTRY → CLAIM_LEDGER → DEPENDENCY_MAP → REPRODUCTION → FORMAL_CHECK → PEER_REVIEW → PUBLICATION`

### 1. SOURCE_REGISTRY

For each source record:
- canonical URL and publisher/repository;
- title, authorship as stated by the source, publication/version date;
- immutable commit SHA or document checksum;
- license and reuse status;
- retrieval timestamp;
- source integrity status.

### 2. CLAIM_LEDGER

Split every manuscript into atomic claims. Each claim receives:
- stable claim ID;
- exact source location (page, section, theorem, equation);
- prerequisites and cited lemmas;
- claim type: definition, computation, proposition, theorem, conjecture, interpretation;
- status: `UNREAD`, `UNDER_REVIEW`, `REPRODUCED`, `FORMALLY_CHECKED`, `INDEPENDENTLY_CONFIRMED`, `DISPUTED`, or `BLOCKED`;
- reviewer notes and evidence links.

A status may only advance when its evidence is attached. A program output alone cannot promote a mathematical theorem to independently confirmed.

### 3. DEPENDENCY_MAP

Represent the proof as a directed acyclic graph where possible:
- definitions;
- imported theorems;
- intermediate lemmas;
- computational invariants;
- final obstruction;
- assumptions and conventions.

Cycles or hidden assumptions must be surfaced rather than silently resolved.

### 4. REPRODUCTION

Start with the smallest independently checkable objects:
- identify the exact construction and conventions;
- reproduce stated finite computations where source code/data permit;
- test boundary cases and normalization choices;
- compare outputs against manuscript tables and equations;
- preserve scripts, environment lockfiles, logs, and hashes.

Numerical or symbolic agreement is supporting evidence, not a substitute for the proof.

### 5. FORMAL_CHECK

Use the exact Lean version and dependency revisions specified by the upstream project. In a clean environment:
- inspect the formal statement and imported axioms;
- build the project;
- run the relevant Lean target;
- record command, toolchain, dependency revisions, exit code, and full log;
- audit for `sorry`, custom axioms, unsafe shortcuts, or untrusted external oracles where applicable.

A Lean file existing in GitHub is not the same as a successful Lean build. A successful build checks only the proposition encoded by that file, not every claim in the accompanying papers.

### 6. PEER_REVIEW

Track independent reviews separately from internal reproduction. Record reviewer identity only when public and consented, review scope, date, objections, and resolution. Never present a preliminary reading as consensus.

### 7. PUBLICATION

Generate a report containing:
- what was checked;
- what was not checked;
- exact reproducibility instructions;
- known limitations;
- unresolved objections;
- evidence-backed status for every headline claim.

## System roles

- **JARVISER — orchestration and governance:** assigns tasks, tracks approvals, maintains provenance and audit history. It must not silently upgrade evidence status.
- **OLAMAQ — compute and execution:** manages reproducible environments, symbolic/numerical jobs, resource budgets, and artifacts.
- **RIMA — research and strategy:** discovers related literature, proposes alternative approaches, and flags contradictions. Suggestions remain hypotheses until verified.
- **Lean — proof assistant:** checks formal proofs against the declared Lean environment.
- **SDT5D — research workspace:** presents sources, proof graphs, experiment runs, dimensional models, and evidence status.

## Dimensional scope

The label SDT5D is the platform's research identity, not a claim that a fifth physical or mathematical dimension has been discovered.

The lab should support:
- dimensions 1–3: foundational geometry and topology examples;
- dimension 4: smooth/topological distinction and exotic four-sphere benchmark;
- dimension 5 and higher: comparative study of known theorems and constructions.

A dimension selector is a study parameter. It must not imply that results in one dimension automatically generalize to another.

## Initial milestones

### M0 — Source integrity
- [ ] Pin upstream repository commit and six manuscript inventory.
- [ ] Record checksums and license metadata.
- [ ] Capture the exact Lean toolchain and dependency revisions.

### M1 — Lean reproduction
- [ ] Inspect `lean/docs/381.md` and referenced Lean files.
- [ ] Build in a clean, pinned environment.
- [ ] Run the relevant theorem target and save full logs.
- [ ] Audit the formal statement, assumptions, and axiom dependencies.
- [ ] Publish a reproducibility report without overstating its scope.

### M2 — Mathematical claim map
- [ ] Extract the main theorem and prerequisite lemmas from the lead manuscript.
- [ ] Map the Khovanov-homology obstruction argument.
- [ ] Identify which claims are covered by the Lean formalization and which are not.
- [ ] Create an explicit list of unresolved mathematical dependencies.

### M3 — Independent computational reconstruction
- [ ] Reproduce selected finite examples and intermediate calculations.
- [ ] Cross-check conventions and normalization.
- [ ] Compare with the paper's stated results.
- [ ] Preserve all scripts and machine-readable outputs.

### M4 — Research interface
- [ ] Source registry and claim ledger.
- [ ] Proof/dependency graph.
- [ ] Experiment runner with immutable run records.
- [ ] Evidence-status dashboard.
- [ ] Exportable research dossier.

## Safety and integrity constraints

- No claim of solving or verifying the smooth four-dimensional Poincaré conjecture without independent mathematical confirmation.
- No fabricated authors, citations, calculations, proof logs, or benchmark results.
- No automatic execution of untrusted repository scripts outside an isolated environment.
- No production database migrations, public routes, or changes to existing TRAMPILLERA modules in this scaffold.
- External AI outputs are leads for investigation, never authoritative evidence by themselves.

## Definition of done for v0.1

The first milestone is complete only when a clean, reproducible Lean build has been run and its exact scope is documented. If the upstream project cannot be built, the outcome must be recorded as `BLOCKED` with the error and environment details — never as success.

---
**Current state:** architecture and verification protocol drafted. No mathematical result has yet been reproduced by this lab.


## M0 source pin — captured 2026-12-06

The upstream OpenAI repository was inspected directly. Pin the benchmark to this immutable source commit rather than relying on a moving `main` branch:

- Repository: https://github.com/openai/math
- Upstream commit: `231fff3d84657fd4e36282e32c099d048bbe6b68`
- Commit message: `Add six manuscripts on exotic four-spheres and the accompanying Lean formalization`
- Lean toolchain: `leanprover/lean4:v4.34.1`
- Lake project file: `lean/lakefile.lean`
- Dependency lock: `lean/lake-manifest.json`
- Formal scope note: `lean/docs/381.md`
- Formal theorem source: `lean/OAI/Geometry/SmoothPoincare.lean`
- Comparator target: `lean/ComparatorChallenges/SmoothPoincare.lean`

The upstream scope note explicitly says that the Lean proof differs from the accompanying papers. The inspected theorem source imports `Mathlib.Geometry.Manifold.PoincareConjecture` and `OAI.Yamabe.ExoticSphere`; its theorem `smooth_dimension_four_false` derives the negation of the dimension-four smooth conjecture from `Yamabe.exotic_four_sphere_exists`. This is a different formal route from the lead Khovanov manuscript.

The pinned project uses a large dependency graph. The manifest and Lake file must be retained together; do not reconstruct dependencies from current package heads.

## M0/M1 execution record — 2026-12-06

- [x] Located and read the upstream source commit and formalization scope note.
- [x] Recorded the exact Lean toolchain and project/manifest paths.
- [x] Identified the exact theorem source and imported existence result.
- [ ] Download the pinned upstream Lean project and dependencies.
- [ ] Run `lake exe cache get` if supported by the pinned project, then `lake build` in a clean environment.
- [ ] Run the relevant Comparator target using the upstream documented command.
- [ ] Inspect the full axiom/dependency report and save logs.

**Execution status: BLOCKED — NOT RUN.** The current execution environment cannot resolve `github.com`, so the pinned repository and Lake dependencies could not be cloned. No Lean build, theorem check, or Comparator run has been performed by SDT5D. This is an environment/network limitation, not evidence for or against the mathematical claim.

Next execution environment requirements:
- outbound HTTPS/Git access to GitHub and the pinned dependency hosts;
- Lean 4.34.1 and the matching Lake version;
- sufficient disk space for the complete Mathlib and transitive dependency cache;
- isolated, disposable workspace; no production credentials or TRAMPILLERA service access.

Do not mark M1 complete until the exact pinned project has built and the target theorem has been checked with logs preserved.
