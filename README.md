# VITA — Validated Infrastructure & Temperature Assurance

An interactive, deterministic pharmaceutical cold-chain command platform and cinematic simulation built for **VitaRoute Life Sciences Logistics (VLL)** (*The Cold Chain Dilemma* — SIBM Pune National Business Case Competition).

**Core Strategic Proposition:** *Own the payload. Rent the wheels. Earn the infrastructure.*

---

## Quick Start

```bash
npm install
npm run dev          # Local development server
npm test             # Deterministic Vitest engine & quality-rule suite
npm run lint         # Oxlint zero-warning check
npm run build        # TypeScript check + production Vite bundle
npm run preview      # Preview production build
```

### Direct Entry URLs
- `/?demo=guided` — Full ~120-second 7-scene cinematic simulation
- `/?demo=instant` — Accelerated 30-second incident & recovery sprint
- `/?demo=manual` — Free-exploration dark simulation mode
- `/` — Full 9-module Enterprise Operational Platform (Experience A)

### Presentation Keyboard Shortcuts (Demo Mode)
- `Space` or `P` — Pause / Resume simulation & audio
- `M` — Mute / Unmute audio
- `R` — Restart deterministic scenario from `T+00:00`
- `F` — Toggle Fullscreen
- `←` / `→` — Previous / Next scene
- `1`–`7` — Jump directly to Scene 1–7
- `Esc` — Exit fullscreen or return to Operational Platform

---

## Product Architecture

- **Centralized Case & Assumptions Layer** (`src/config/caseData.ts`, `src/config/assumptions.ts`, `src/config/geoNetwork.ts`, `src/config/scenarios.ts`): Isolates verified case numbers (`CASE_DATA`), arithmetic derivations (`DERIVED`), proposed targets (`TARGET`), simulated telemetry (`SIMULATED`), and unreconciled exhibit gaps (`ASSUMPTION`).
- **Simulation & Thermal Engines** (`src/engines/simulationEngine.ts`, `src/engines/payloadProtection.ts`): Deterministic seeded PRNG (`mulberry32`), independent Compartment Air vs. Payload Core thermal evolution, dual-scenario (`LEFT: Existing VLL` vs `RIGHT: VITA Payload-Controlled`), configurable pack-out library, and hospital receiving-readiness escalation rules (`24h` appt, `2h` ETA, `30m` driver/dispatch, `60m` admin, `60%` planning, `80%`/limit activation).
- **Quality & QAD Governance** (`src/engines/qualityRules.ts`): Blocks Operations and Commercial roles from releasing held stock, mandates evidence collection + manufacturer stability input prior to QA Lead disposition (`Release`, `Continued Hold`, `Reject`), enforces 7-point Quality-Assured Delivery (QAD) pass/fail rules without fabricating historical QAD baselines, and blocks ineligible 3PL partners inside the simulation.
- **Modular Capital-Gate Simulator** (`src/engines/financialEngine.ts`): Supports **Official Case Baseline**, **Scenario S**, and hot-swappable **Research Financial JSON** imports while respecting the ₹10.0 Cr ceiling and 13% cost of capital.
- **3D Cold Chain Digital Twin** (`src/components/twin/ColdChainTwin3D.tsx`): Procedural Three.js cutaway of the refrigerated truck, cargo bay, VIP insulated shipper, conditioned PCM coolant packs, vaccine payload, independent payload logger, animated airflow, and hospital receiving dock.
- **Procedural Web Audio Engine** (`src/engines/audioEngine.ts`): 100% offline Web Audio API synthesizer (engine, compressor, airflow, door latches, barcode scans, warning chimes, excursion alarms, recovery chime) + optional SpeechSynthesis narration with captions.
