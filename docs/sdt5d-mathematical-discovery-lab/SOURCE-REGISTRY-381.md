# SDT5D Source Registry — Benchmark 381

**Snapshot date:** 2026-12-06  
**Upstream:** https://github.com/openai/math  
**Pinned upstream commit:** `231fff3d84657fd4e36282e32c099d048bbe6b68`  
**Snapshot policy:** all source links below are pinned to the commit above; do not silently substitute the upstream default branch.

## Primary source inventory

| ID | Manuscript | Evidence role |
|---|---|---|
| OAI-381-P1 | [Exotic four-spheres detected by Khovanov homology](https://github.com/openai/math/blob/231fff3d84657fd4e36282e32c099d048bbe6b68/preprints/Exotic-four-spheres-detected-by-Khovanov-homology-December-4-2026/README.md) | Main Khovanov-homology construction and obstruction claim |
| OAI-381-P2 | [Gluing, sweep operators and skein width in dimension four](https://github.com/openai/math/tree/231fff3d84657fd4e36282e32c099d048bbe6b68/preprints/Gluing-sweep-operators-and-skein-width-in-dimension-four-December-4-2026) | Supporting gluing and skein-width machinery |
| OAI-381-P3 | [A smoothly knotted two-sphere with infinite cyclic knot group](https://github.com/openai/math/tree/231fff3d84657fd4e36282e32c099d048bbe6b68/preprints/A-smoothly-knotted-two-sphere-with-infinite-cyclic-knot-group-December-4-2026) | Related smooth-knotting result |
| OAI-381-P4 | [Polynomial monopole degrees and infinitely many exotic four-spheres](https://github.com/openai/math/tree/231fff3d84657fd4e36282e32c099d048bbe6b68/preprints/Polynomial-monopole-degrees-and-infinitely-many-exotic-four-spheres-December-4-2026) | Gauge-theoretic route and infinitude claim |
| OAI-381-P5 | [The exact Yamabe invariant of an exotic four-sphere](https://github.com/openai/math/tree/231fff3d84657fd4e36282e32c099d048bbe6b68/preprints/The-exact-Yamabe-invariant-of-an-exotic-four-sphere-December-4-2026) | Yamabe invariant construction and obstruction |
| OAI-381-P6 | [The connected-sum monoid of smooth homotopy four-spheres](https://github.com/openai/math/tree/231fff3d84657fd4e36282e32c099d048bbe6b68/preprints/The-connected-sum-monoid-of-smooth-homotopy-four-spheres-December-4-2026) | Connected-sum structure claim |

The six titles and their association with family 381 are recorded in the upstream scope note and history. Directory links are source pointers, not a claim that every PDF or argument has been independently read or checked.

## Formal artifact

- [Scope note](https://github.com/openai/math/blob/231fff3d84657fd4e36282e32c099d048bbe6b68/lean/docs/381.md)
- [Lean theorem source](https://github.com/openai/math/blob/231fff3d84657fd4e36282e32c099d048bbe6b68/lean/OAI/Geometry/SmoothPoincare.lean)
- [Lean toolchain](https://github.com/openai/math/blob/231fff3d84657fd4e36282e32c099d048bbe6b68/lean/lean-toolchain)
- [Lake project](https://github.com/openai/math/blob/231fff3d84657fd4e36282e32c099d048bbe6b68/lean/lakefile.lean)
- [Lake manifest](https://github.com/openai/math/blob/231fff3d84657fd4e36282e32c099d048bbe6b68/lean/lake-manifest.json)

## Scope caveat

The upstream Lean scope note says the formalized proof differs from the arguments in the accompanying papers. The inspected theorem source proves the negation of the dimension-four smooth conjecture using the imported `Yamabe.exotic_four_sphere_exists` result and a lifting argument. Do not describe this as a formalization of the Khovanov proof, all six manuscripts, or the infinite-family claim.

## Evidence status

- Source identity and pinned commit: **RECORDED**
- Six-manuscript inventory: **RECORDED FROM UPSTREAM SCOPE NOTE**
- Lean toolchain and dependency manifest: **RECORDED**
- Clean Lean build by SDT5D: **NOT RUN — BLOCKED BY NETWORK ACCESS**
- Comparator run by SDT5D: **NOT RUN**
- Independent mathematical confirmation: **NOT ESTABLISHED HERE**

A source being present in the registry does not mean its mathematics has been validated.
