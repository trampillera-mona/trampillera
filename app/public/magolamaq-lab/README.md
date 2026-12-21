# MAGOLAMAQ HYBRID LAB v0.1

Browser-local research prototype for Binary + Ternary + Intelligent Redistribution.

## Implemented
- Binary reference arithmetic using native JavaScript safe integers.
- SETUN-inspired balanced ternary representation with digits -1, 0, +1.
- Balanced ternary conversion, addition and multiplication.
- Three-valued logic with a documented min/max interpretation and explicit unknown state.
- Deterministic arithmetic, logic and scenario workloads.
- Five-sample median timing and checksum equivalence checks.
- Four routing policies: Binary Priority, Ternary Priority, Parallel Hybrid and Intelligent Auto.
- Visible routing ledger and experiment log.

## Not implemented
- Not an emulator of original Soviet SETUN hardware.
- No physical ternary processor or ternary GPU.
- No neural-network, image-generation, video-rendering or 3D acceleration.
- Browser timings measure JavaScript on the current device only.
- Dispatcher is deterministic rule-based software, not a trained AI model.
- Rendering appears as a planned adapter task and is not executed here.

## Run locally
Serve the repository with any static HTTP server and open app/public/magolamaq-lab/.
For example, from the repository root run: python3 -m http.server 8080
Then open http://localhost:8080/app/public/magolamaq-lab/.

## Interpretation
Use identical workloads and iteration counts. Compare median timing, repeat on the same device/browser, and treat tiny differences as noise. Checksum equality validates only the tested outputs. Browser timing is not a GPU, video-rendering or production benchmark.

## Architecture
MAGOLAMAQ MASTER ORCHESTRATOR -> workload analysis -> BINARY ENGINE + SETUN-INSPIRED TERNARY ENGINE -> INTELLIGENT REDISTRIBUTION -> routing ledger and audit.
