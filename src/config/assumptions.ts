import type { DataProvenance } from './types';

export interface AssumptionEntry {
  id: string;
  category:
    | 'Financial Exhibit Gap'
    | 'Unit Economics'
    | 'Thermal Model'
    | 'Network Geography'
    | 'Decision Gate Threshold';
  title: string;
  provenance: DataProvenance;
  status: 'UNRESOLVED_IN_CASE' | 'ILLUSTRATIVE_DEFAULT' | 'CALIBRATED_FROM_CASE';
  description: string;
  impactOnModel: string;
  editableFieldKey?: string;
}

export const ASSUMPTIONS_REGISTER: AssumptionEntry[] = [
  {
    id: 'ASM-FIN-01',
    category: 'Financial Exhibit Gap',
    title: 'Zone-Level Distribution Cost Breakdown Missing',
    provenance: 'ASSUMPTION',
    status: 'UNRESOLVED_IN_CASE',
    description:
      'The case states a 22% outsourcing premium over current zone-level distribution costs, while providing aggregate annual OpEx (₹16.80 Cr) rather than per-zone baseline transport/storage schedules.',
    impactOnModel:
      'Outsourcing cost defaults to a blended baseline derived from aggregate OpEx (₹140/dose) until zone-level cost exhibits are reconciled. Users can override base zone OpEx and outsourcing premium directly.',
    editableFieldKey: 'outsourcingPremiumPct',
  },
  {
    id: 'ASM-FIN-02',
    category: 'Financial Exhibit Gap',
    title: 'DCF / NPV & Payback Missing Inputs (Tax, Depreciation, Asset Life)',
    provenance: 'ASSUMPTION',
    status: 'UNRESOLVED_IN_CASE',
    description:
      'Case provides initial CapEx (₹8.5 Cr Owned / ₹4.8 Cr Hybrid / ₹0 Outsourced) and 13% cost of capital, but omits corporate tax rate, asset depreciation life, terminal salvage value, working capital cycle, and annual fixed-vs-variable OpEx split.',
    impactOnModel:
      'VITA explicitly suppresses unvalidated NPV/IRR claims and displays an explicit Missing Inputs banner unless illustrative assumptions are enabled for sensitivity analysis.',
  },
  {
    id: 'ASM-FIN-03',
    category: 'Financial Exhibit Gap',
    title: 'Unreconciled Exhibit Notice (No Source PDF Attached in Workspace)',
    provenance: 'ASSUMPTION',
    status: 'UNRESOLVED_IN_CASE',
    description:
      'No supplemental PDF file was present in the local workspace; core financial and geographic baselines are locked to the verified case figures supplied in the project brief, isolated in src/config/caseData.ts.',
    impactOnModel:
      'Any additional exhibit tables discovered during team research can be dropped into caseData.ts without refactoring engines or UI.',
  },
  {
    id: 'ASM-THM-01',
    category: 'Thermal Model',
    title: 'Illustrative First-Order Thermal Transfer Curve',
    provenance: 'SIMULATED',
    status: 'ILLUSTRATIVE_DEFAULT',
    description:
      'Cargo bay temperature evolution (+4.8°C → +8.4°C during compressor fault) uses a deterministic illustrative thermal drift function responsive to ambient heat (+34.5°C), door opening, and reefer power state.',
    impactOnModel:
      'Demonstrates operational detection and escalation mechanics; does NOT represent validated thermal qualification (DQ/IQ/OQ/PQ) of any physical trailer.',
  },
  {
    id: 'ASM-GEO-01',
    category: 'Network Geography',
    title: 'Cross-Docking & Proposed Candidate Hub Locations',
    provenance: 'ASSUMPTION',
    status: 'ILLUSTRATIVE_DEFAULT',
    description:
      'Pune central hub and major Maharashtra demand cities use true coordinates. Regional cross-docking relays are shown at corridor level without inventing street facilities; Nagpur–Vidarbha regional hub is marked strictly as a Proposed Candidate.',
    impactOnModel:
      'Prevents false depiction of unbuilt infrastructure as existing capacity.',
  },
  {
    id: 'ASM-GATE-01',
    category: 'Decision Gate Threshold',
    title: 'Configurable Stage-Gate Investment Thresholds',
    provenance: 'ASSUMPTION',
    status: 'ILLUSTRATIVE_DEFAULT',
    description:
      'The 6-stage investment gate engine evaluates Manufacturer Volume Commitment (≥70% for capital release), Partner Reliability (≥92%), Demand Realization (≥65%), and CapEx Ceiling (≤₹10.0 Cr).',
    impactOnModel:
      'All thresholds are transparent and live-reactive so the CFO/MD can stress-test when capital should remain staged vs released.',
  },
];
