# Claim Ledger — OpenAI Family 381 / Smooth 4D Poincaré

**Status date:** 2026-12-06  
**Upstream snapshot:** `openai/math@231fff3d84657fd4e36282e32c099d048bbe6b68`  
**SDT5D status:** source-read; not independently rebuilt; not independently refereed.

## Claim separation

| ID | Claim | Evidence artifact | What the artifact establishes | SDT5D status |
|---|---|---|---|---|
| C381-01 | There exists a smooth 4-manifold homeomorphic but not diffeomorphic to the standard 4-sphere. | `OAI.Yamabe.ExoticSphere.exotic_four_sphere_exists` | The Lean source states this existence result and constructs it from the named filling/count pipeline. | Source inspected; build not run here. |
| C381-02 | The smooth 4-dimensional Poincaré conjecture, in the formalized formulation, is false. | `OAI.Geometry.SmoothPoincare.smooth_dimension_four_false` | Derives the negation from C381-01, with a universe-lifting argument. | Source inspected; build and Comparator not run here. |
| C381-03 | Khovanov-homology construction proves exotic 4-spheres. | Manuscripts 1–2 and scope note `lean/docs/381.md`. | The scope note explicitly says the Lean proof differs from the accompanying papers. | Manuscript claim; not established by the inspected Lean theorem. |
| C381-04 | There are infinitely many pairwise nondiffeomorphic smoothings / the exact Yamabe invariant is `-8√2π`. | Manuscripts 4–5. | These are manuscript claims; the scope note says the Lean proof rules out diffeomorphism directly without computing the Yamabe invariant. | Not covered by the inspected theorem. |
| C381-05 | A smoothly knotted 2-sphere with infinite cyclic knot group exists. | Manuscript 3. | Separate manuscript claim. | Not covered by the inspected theorem. |
| C381-06 | The connected-sum monoid of smooth homotopy 4-spheres is not finitely generated. | Manuscript 6. | Separate manuscript claim. | Not covered by the inspected theorem. |

## Formal statement boundary

The challenge defines `SmoothConjectureFor n` as: every Hausdorff smooth n-manifold homotopy equivalent to the standard sphere is diffeomorphic to it. The target theorem is its negation at `n = 4`.

This is a statement about the formalized proposition and its Lean environment. It must not be silently expanded into all claims in the six manuscripts.

## Comparator configuration recorded

- Challenge module: `ComparatorChallenges.SmoothPoincare`
- Solution module: `OAI.Geometry.SmoothPoincare`
- Theorem: `OAI.Geometry.SmoothPoincare.smooth_dimension_four_false`
- Permitted axioms: `propext`, `Quot.sound`, `Classical.choice`
- `enable_nanoda: false`

Configuration inspection is not a Comparator execution. No SDT5D build, Comparator run, axiom audit, or independent mathematical referee review is claimed in this ledger.

## Evidence discipline

- `SOURCE_READ` means source text was retrieved and inspected at the pinned upstream commit.
- `BUILD_PASS` requires an actual clean `lake build` at that commit.
- `COMPARATOR_PASS` requires an actual Comparator run against the challenge.
- `AXIOM_AUDIT_PASS` requires actual Lean output (for example `#print axioms`) for the target declaration.
- `INDEPENDENT_REVIEW` requires an identifiable independent mathematical review.
- A missing check is `NOT_RUN`, not a failure and not a pass.

## Upstream references

- [Pinned OpenAI source commit](https://github.com/openai/math/commit/231fff3d84657fd4e36282e32c099d048bbe6b68)
- [Formalization scope note](https://github.com/openai/math/blob/231fff3d84657fd4e36282e32c099d048bbe6b68/lean/docs/381.md)
- [Main theorem source](https://github.com/openai/math/blob/231fff3d84657fd4e36282e32c099d048bbe6b68/lean/OAI/Geometry/SmoothPoincare.lean)
- [Existence theorem source](https://github.com/openai/math/blob/231fff3d84657fd4e36282e32c099d048bbe6b68/lean/OAI/Yamabe/ExoticSphere.lean)
- [Comparator challenge](https://github.com/openai/math/blob/231fff3d84657fd4e36282e32c099d048bbe6b68/lean/ComparatorChallenges/SmoothPoincare.lean)
- [Comparator configuration](https://github.com/openai/math/blob/231fff3d84657fd4e36282e32c099d048bbe6b68/lean/ComparatorChallenges/SmoothPoincare.json)
