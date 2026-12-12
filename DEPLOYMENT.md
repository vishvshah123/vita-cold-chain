# VITA — Deployment & Presentation Script

## Vercel Deployment Instructions

1. Ensure the project builds cleanly:
   ```bash
   npm test
   npm run build
   ```
2. `vercel.json` is preconfigured for SPA routing (`rewrites` to `/index.html`).
3. Deploy via Vercel CLI or Git integration:
   ```bash
   npx vercel --prod
   ```
   - Framework Preset: `Vite`
   - Build Command: `npm run build`
   - Output Directory: `dist`
   - Environment Variables / API Keys Required: **None** (100% client-side offline-capable bundle).

---

## Competition Demo Presentation Script (~120 Seconds)

1. **Launch (`/?demo=guided` or "Launch Live Simulation" button)** — Initial click unlocks Web Audio.
2. **Scene 1 — Capacity Constraint (0:00–0:16):** Point to Maharashtra map showing 12L current doses at 96% peak utilization, +4L potential demand, and Nagpur–Vidarbha accounting for 50% (+2L) of new growth. Introduce thesis: *"Own the payload. Rent the wheels. Earn the infrastructure."*
3. **Scene 2 — Dual-Scenario Disruption Starts (0:16–0:33):** Highlight LEFT (Existing VLL) vs RIGHT (VITA Payload-Controlled) starting under identical +34.5°C ambient and reefer fault timing. Note separate Compartment Air vs Payload Core readouts.
4. **Scene 3 — Shipper Cutaway & Hospital Receiving Bay Wait (0:33–0:53):** Show 3D cutaway inside the VIP shipper (PCM coolant packs + vaccine payload + independent logger) and the animated hospital receiving bay wait (30m dispatch / 60m admin / 60% / 80% thresholds).
5. **Scene 4 — Interactive Intervention & 5-Stage QA Gate (0:53–1:17):** Simulation pauses cleanly. Click **Activate Contingency Relay** (reroutes to Jalna–Washim Relay #CR-19). Show temperature recovering while QA Hold remains locked. Switch role to **QA_LEAD**, click **1. Collect Evidence**, **2. Stability: Within Budget**, and **QA Release**.
6. **Scene 5 — QAD & Partner Eligibility (1:17–1:32):** Review the 7-point QAD score (noting no fabricated historical QAD baseline) and show how ineligible partner `PTR-VIDARBHA-BUDGET` is blocked due to expired calibration.
7. **Scene 6 — Capital-Gate Simulator (1:32–1:48):** Toggle **Official** vs **Scenario S**, adjust Demand Realisation / Commitment sliders, and show the 6 stage-gates and 4 infrastructure postures (`Reserve Partner Capacity`, `Continue Outsourcing`, `Lease Infrastructure`, `Evaluate Ownership`).
8. **Scene 7 — Executive Outcome (1:48–2:00):** Conclude on the executive readiness summary (*"Own the payload. Rent the wheels. Earn the infrastructure."*) and click **Inspect Incident Report** to show the printable QA dossier & CSV exports.

---

## Known Limitations & Disclosures

- **Case PDF Source:** No supplemental PDF file was present in `d:\SIMBI2.0`; all baseline numbers are sourced directly from the verified case brief and isolated in `src/config/caseData.ts`.
- **Thermal Model:** Temperature curves and 3D digital twin visuals are illustrative operational simulations, not validated thermodynamic CFD or equipment PQ models.
- **Unresolved Financial Exhibits:** Zone-level unit distribution costs, asset depreciation life, tax rate, and terminal salvage values are omitted in the case summary; audited NPV/IRR is intentionally suppressed rather than fabricated.
