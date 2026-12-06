# M2 — Proof Reconstruction (static source analysis)

**Status: PARTIAL / NOT FORMALLY EXECUTED.** This note records a source-level reconstruction at the immutable upstream revision below. It does not claim a Lean build, Comparator pass, independent proof, or independent mathematical confirmation.

## 1. Immutable source identity

- Upstream: https://github.com/openai/math
- Pinned upstream commit: `231fff3d84657fd4e36282e32c099d048bbe6b68`
- Lean toolchain: `leanprover/lean4:v4.34.1`
- Target module: `OAI.Geometry.SmoothPoincare`
- Target theorem: `OAI.Geometry.SmoothPoincare.smooth_dimension_four_false`
- Main imported construction: `OAI.Yamabe.ExoticSphere`
- Comparator challenge: `ComparatorChallenges/SmoothPoincare.json`

All conclusions below are limited to static inspection of the pinned source files.

## 2. What the target theorem actually states

The formal definition `SmoothConjectureFor 4` quantifies over Hausdorff smooth manifolds modelled on `EuclideanSpace ℝ (Fin 4)`, with an infinite-smooth structure, and says that a manifold homotopy equivalent to the standard unit 4-sphere is diffeomorphic to it.

The theorem `smooth_dimension_four_false` proves the negation of that formal proposition by obtaining a smooth four-manifold that is homeomorphic, but not diffeomorphic, to the standard four-sphere, then transporting it through `ULift` to fit the theorem's universe parameter.

This is a counterexample to the stated formal smooth-conjecture proposition. It is not, by itself, a formalization of all six accompanying papers or of every claimed infinite family.

## 3. Proof dependency graph — top level

```text
OAI.Geometry.SmoothPoincare.smooth_dimension_four_false
|
+-- import Mathlib.Geometry.Manifold.PoincareConjecture
|   +-- SmoothConjectureFor definition / standard sphere / homotopy and diffeomorphism interfaces
|
+-- import OAI.Yamabe.ExoticSphere
    |
    +-- ExoticFourSphereExists
    |
    +-- filling_has_degree_two_and_is_exotic
        |
        +-- filling_homeomorphic
        |   +-- Holonomy.simplyConnected_filling
        |   +-- sphere-recognition route (as described by source comments)
        |
        +-- filling_calibration
        |   +-- reference geometry
        |   +-- drilling / compatible fillings
        |   +-- surgery construction and geometric input
        |
        +-- Localization.count_transfer_hypotheses filling_calibration
        |
        +-- CountTransfer.calibrated_of_transfer
        |   +-- count_two
        |   +-- DegreeTwoEndpoint
        |   +-- IndexConditions on a topological sphere
        |   +-- canonical SpinGauge structure / target charge
        |   +-- Fredholm / monopole count machinery
        |
        +-- calibrated.not_diffeomorphic_sphere
            +-- degree-two count obstruction
            +-- contradiction with diffeomorphism to standard sphere
```

This is a dependency outline, not a complete transitive import graph. Each leaf still requires recursive expansion and source-level audit.

## 4. Reconstructed mathematical argument

1. A prescribed smooth four-manifold called `filling` is constructed through the surgery/filling modules.
2. The source asserts that this filling is simply connected and has Euler characteristic two; a sphere-recognition result is used to obtain a homeomorphism to the standard topological four-sphere.
3. A geometric calibration input is established for the filling. The source builds this through reference geometry, drilling, and compatible paired fillings.
4. A count-transfer theorem turns the calibration input, together with the topological-sphere property, into a calibrated absolute degree-two count for a monopole/Fredholm equation.
5. The calibrated count obstructs a diffeomorphism to the standard smooth sphere.
6. Therefore the filling is a smooth manifold homeomorphic but not diffeomorphic to the standard four-sphere.
7. The target theorem uses a universe lift (`ULift`) and a diffeomorphism equivalence to transport this counterexample into the universe required by `SmoothConjectureFor.{u} 4`.

## 5. Important formal distinctions

- `ComparatorChallenges/SmoothPoincare.lean` is the challenge statement and contains `sorry`; it is not the proof-bearing solution.
- `OAI/Geometry/SmoothPoincare.lean` is the solution module and imports `OAI.Yamabe.ExoticSphere`.
- `OAI/Yamabe/ExoticSphere.lean` proves the existence result from the filling, topology, calibration, and degree-two obstruction.
- The scope note `lean/docs/381.md` explicitly says that the Lean proof differs from the arguments in the accompanying papers. It describes torus fillings and a nonabelian monopole count, and says the formal proof rules out diffeomorphism directly without computing the Yamabe invariant.
- The source comment in `CountTransfer/Calibration.lean` describes the count as an absolute degree-two count and identifies the calibrated count as the smooth obstruction. This is a formal source claim; its mathematical correctness has not been independently assessed here.

## 6. M2 audit questions / risk register

| ID | Question | Why it matters | State |
|---|---|---|---|
| M2-R1 | Does the formal `ExoticFourSphere` definition match the intended geometric category and all required manifold hypotheses? | Prevents a mismatch between theorem statement and mathematical claim. | OPEN |
| M2-R2 | Is the sphere-recognition input correctly applied to the constructed filling? | Supports the homeomorphism half of exoticity. | OPEN |
| M2-R3 | Are the surgery, drilling, and calibration hypotheses established without hidden assumptions? | Supports the construction's geometric input. | OPEN |
| M2-R4 | Does the degree-two count theorem faithfully encode the intended nonabelian monopole invariant? | Central smooth obstruction. | OPEN |
| M2-R5 | Are orientation, charge, regularity, compactness, isolation, and Fredholm hypotheses correctly connected? | Potential technical failure points in the count transfer. | OPEN |
| M2-R6 | Does the final obstruction theorem apply to precisely the diffeomorphism notion used by `ExoticFourSphere`? | Closes the non-diffeomorphism argument. | OPEN |
| M2-R7 | Does the formal proposition capture the intended smooth Poincaré statement, including universe and manifold assumptions? | Prevents overclaiming from a formal counterexample. | OPEN |
| M2-R8 | Does the formal proof correspond to the informal arguments in each of the six papers? | The upstream scope note explicitly warns that it differs. | NOT CLAIMED |

## 7. Immediate independent control experiments

1. **Statement audit:** independently restate `SmoothConjectureFor 4` in ordinary mathematical language and compare every hypothesis and conclusion.
2. **Imported theorem audit:** trace `ExoticFourSphereExists` to `filling_has_degree_two_and_is_exotic`, and expand the proof dependencies of `filling_homeomorphic`, `filling_calibration`, and `calibrated_of_transfer`.
3. **Axiom/declaration audit:** after the clean build is possible, run `#print axioms OAI.Geometry.SmoothPoincare.smooth_dimension_four_false`; separately search for `sorry`, `admit`, custom axioms, and unresolved declarations in the transitive proof dependencies.
4. **Comparator audit:** execute the exact pinned challenge only after its toolchain and all three executables (`comparator`, `landrun`, `lean4export`) are version-recorded.
5. **Mathematical cross-check:** compare the formal definitions and key lemmas with the original papers, with special attention to the nonabelian monopole count and the degree-two obstruction.

## 8. Current evidence state

- Pinned source identity: **RECORDED**
- Target theorem and formal proposition: **INSPECTED**
- Top-level proof route: **RECONSTRUCTED FROM SOURCE**
- Full transitive dependency graph: **INCOMPLETE**
- Mathematical validity of every imported construction: **NOT INDEPENDENTLY ESTABLISHED**
- Lean clean build: **NOT RUN**
- Comparator: **NOT RUN**
- Axiom audit: **NOT RUN**
- Independent verification: **NOT ESTABLISHED**

Do not promote this M2 source reconstruction to M3 verification. Infrastructure failures and unexecuted checks remain `NOT_RUN`, never `PASS`.
