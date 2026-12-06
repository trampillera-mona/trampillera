# M3 — Reproduction and independent verification protocol

**Status: NOT RUN.** This document records a reproducible procedure. It is not evidence that the Lean build, Comparator, or axiom audit has passed.

## 1. Immutable source identity

- Upstream repository: https://github.com/openai/math
- Upstream commit: `231fff3d84657fd4e36282e32c099d048bbe6b68`
- Lean project directory: `lean/`
- Toolchain file: `lean/lean-toolchain` (pinned upstream to `leanprover/lean4:v4.34.1`)
- Lake manifest: `lean/lake-manifest.json`
- Solution module: `OAI.Geometry.SmoothPoincare`
- Target theorem: `OAI.Geometry.SmoothPoincare.smooth_dimension_four_false`
- Comparator challenge: `ComparatorChallenges/SmoothPoincare.json`

Do not silently substitute the upstream branch head for the pinned commit. Preserve the original manifest and record any intentional dependency-resolution changes.

## 2. Required tooling

The upstream Comparator instructions require these executables on `PATH`:

- `comparator`
- `landrun`
- `lean4export`

The upstream instructions do not provide pinned installer versions in the challenge README. Therefore record each installed tool's version and source/release identifier in the execution record. Do not claim a fully pinned environment until those versions are fixed.

## 3. Lean reproduction

Run in a clean checkout of the exact upstream commit:

```sh
git clone https://github.com/openai/math.git
cd math
git checkout 231fff3d84657fd4e36282e32c099d048bbe6b68
git rev-parse HEAD
cd lean
cat lean-toolchain
lake update
lake exe cache get
lake build OAI.Geometry.SmoothPoincare
```

Record the complete stdout/stderr, exit code, tool versions, and the resulting `.lake` dependency state. The upstream Comparator README specifies `lake update` followed by `lake exe cache get`; because dependency resolution can alter the manifest, preserve a copy and hash of the checked-in `lake-manifest.json` before and after the command. Any change must be explained, not discarded from the record.

If the focused target fails because the package's build graph or imports require a broader target, record the exact failure and investigate before expanding to `lake build`. Do not interpret a timeout, missing dependency, or network failure as a mathematical counterexample.

## 4. Comparator reproduction

After the required executables are installed and available on `PATH`, run from `lean/`:

```sh
lake env comparator ComparatorChallenges/SmoothPoincare.json
```

This is the exact invocation documented by the upstream Comparator challenge README. Preserve the complete output and exit code. A Comparator pass is a distinct status from a Lean build pass and does not replace independent mathematical review.

The challenge configuration permits only:

- `propext`
- `Quot.sound`
- `Classical.choice`

## 5. Axiom audit

Create a temporary Lean file outside the upstream checkout, for example `/tmp/sdt5d_axiom_audit.lean`, with:

```lean
import OAI.Geometry.SmoothPoincare
#print axioms OAI.Geometry.SmoothPoincare.smooth_dimension_four_false
```

Then run:

```sh
lake env lean /tmp/sdt5d_axiom_audit.lean
```

Capture the complete output. Compare the reported axioms with the permitted list in `ComparatorChallenges/SmoothPoincare.json`. Record any additional axioms, admitted declarations, or unresolved constants explicitly. Do not infer the result from source inspection alone.

## 6. Execution record schema

For every run, record:

- UTC timestamp and operator
- machine/container image and OS
- upstream commit and `git status --short`
- Lean, Lake, elan, Comparator, landrun, and lean4export versions
- SHA-256 of `lean-toolchain` and `lake-manifest.json` before/after
- exact command, exit code, complete log artifact and its SHA-256
- outcome: `PASS`, `FAIL`, or `NOT_RUN`
- deviations and unresolved issues

Never convert `NOT_RUN`, timeout, infrastructure failure, or partial output into `PASS`.

## 7. Scope and interpretation

The challenge targets one Lean theorem: the negation of the stated smooth four-dimensional Poincaré conjecture formalization. A successful Lean build checks elaboration/type-checking of the selected formalization in its declared environment. Comparator checks the configured challenge under its own rules. Neither result alone independently validates every mathematical argument in the six manuscripts, the geometric interpretation of every construction, or the correctness of the translation from informal mathematics into formal definitions.

The upstream challenge statement file contains a `sorry` placeholder as the comparison target; it is not the proof-bearing solution module. The configured solution module is `OAI.Geometry.SmoothPoincare`. Keep these roles distinct in reports.

**Current verified state for this lab:** source files and configuration were inspected statically at the pinned commit. No Lean build, Comparator execution, or axiom audit has been run in this environment. M3 therefore remains open.
