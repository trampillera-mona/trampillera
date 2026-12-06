# Proof Dependency Graph — OpenAI Family 381

**Pinned upstream:** `openai/math@231fff3d84657fd4e36282e32c099d048bbe6b68`  
**Analysis type:** static source trace, not a compiled dependency graph.

## Top-level derivation

```text
OAI.Yamabe.Surgery.ExceptionalCap.Filling
  └─ filledManifold = X(3,4,0)
      ├─ FillingCalibration.filling_homeomorphic
      │   └─ Holonomy.simplyConnected_filling
      │       + sphere recognition (simply connected + Euler characteristic 2)
      │           └─ homeomorphic to standard S⁴
      │
      └─ FillingCalibration.filling_calibration
          ├─ reference geometry
          ├─ drilling geometry
          ├─ paired fillings / compatible geometry path
          └─ Localization.GeometricInput
              └─ Localization.count_transfer_hypotheses
                  └─ CountTransfer.AdmitsTransfer
                      └─ CountTransfer.count_two
                          ├─ exceptional_filling_degree
                          ├─ CountTransfer.Hypotheses
                          ├─ sector_conditions
                          ├─ certified_count
                          └─ DegreeTwoEndpoint
                              └─ calibrated_of_transfer
                                  ├─ topological-sphere bundle classification
                                  ├─ canonical split SpinGauge structure
                                  ├─ charge = target
                                  ├─ Fredholm index / orientation control
                                  └─ absolute degree-two count
                                      └─ Calibrated.not_diffeomorphic_sphere
                                          └─ not diffeomorphic to standard S⁴

ExoticSphere.exotic_four_sphere_exists
  └─ ExoticFourSphereExists:
      smooth structure
      + homeomorphism to S⁴
      + no diffeomorphism to S⁴

SmoothPoincare.smooth_dimension_four_false
  └─ assumes SmoothConjectureFor 4
      └─ applies it to the lifted filling ULift M
          └─ obtains a diffeomorphism to S⁴
              └─ contradicts the non-diffeomorphism obstruction
```

## Inspected source anchors

| Role | Lean module / declaration |
|---|---|
| Constructed closed filling | `OAI.Yamabe.Surgery.ExceptionalCap.Filling.filledManifold` |
| Homeomorphism to sphere | `OAI.Yamabe.Surgery.filling_homeomorphic` |
| Geometric input | `OAI.Yamabe.Surgery.filling_calibration` |
| Count transfer availability | `OAI.Yamabe.CountTransfer.AdmitsTransfer` |
| Count realization | `OAI.Yamabe.CountTransfer.count_two` |
| Calibrated count | `OAI.Yamabe.CountTransfer.calibrated_of_transfer` |
| Smooth obstruction | `OAI.Yamabe.CountTransfer.Calibrated.not_diffeomorphic_sphere` |
| Exotic sphere existence | `OAI.Yamabe.exotic_four_sphere_exists` |
| Final formal statement | `OAI.Geometry.SmoothPoincare.smooth_dimension_four_false` |

## Important structural observation

The formal proof is not a direct Lean formalization of the Khovanov manuscript. The scope note says it follows the torus-filling / nonabelian-monopole-count route and excludes the Yamabe-value computation. The final theorem imports `OAI.Yamabe.ExoticSphere`, obtains an exotic filling, and contradicts the assumed smooth Poincaré statement.

## Open audit questions

1. Rebuild the pinned project with Lean `v4.34.1` and the exact Lake manifest.
2. Run the Comparator challenge against the solution module.
3. Run `#print axioms OAI.Geometry.SmoothPoincare.smooth_dimension_four_false` in the pinned environment and retain raw output.
4. Independently inspect the proof-critical geometric and gauge-theoretic lemmas, especially the sphere recognition, count-transfer hypotheses, Fredholm degree, and obstruction to a diffeomorphism.
5. Compare the formal construction's mathematical content with the six manuscripts; do not treat the six manuscripts as formally checked merely because this one theorem is formalized.

## Execution status

- Source retrieval at pinned commit: `SOURCE_READ`
- Static dependency trace: `SOURCE_ANALYSIS_RECORDED`
- Clean Lean build: `NOT_RUN`
- Comparator: `NOT_RUN`
- Axiom report: `NOT_RUN`
- Independent mathematical review: `NOT_ESTABLISHED`
