import type { StrategicAlternative, ZoneBaseline } from './types';

export const CASE_COMPANY = {
  name: 'VitaRoute Life Sciences Logistics (VLL)',
  platformName: 'VITA — Validated Infrastructure & Temperature Assurance',
  caseTitle: 'The Cold Chain Dilemma',
  currencyUnit: 'INR (₹)',
  requiredTempMinC: 2.0,
  requiredTempMaxC: 8.0,
} as const;

export const CASE_FINANCIALS = {
  annualRevenueCrore: 18.0, // [CASE_DATA]
  annualOperatingProfitCrore: 1.2, // [CASE_DATA]
  annualOpexCrore: 16.8, // [CASE_DATA]
  strategicInvestmentCeilingCrore: 10.0, // [CASE_DATA]
  costOfCapitalPct: 13.0, // [CASE_DATA]
  // Derived baseline unit economics (explicitly tagged as derived blended averages)
  derivedBlendedRevenuePerDoseInr: 150.0, // ₹18 Cr / 12 lakh doses = ₹150/dose
  derivedBlendedOpexPerDoseInr: 140.0, // ₹16.8 Cr / 12 lakh doses = ₹140/dose
  derivedBlendedMarginPerDoseInr: 10.0, // ₹1.2 Cr / 12 lakh doses = ₹10/dose
  derivedOperatingMarginPct: 6.67, // 1.2 / 18.0 = 6.67%
} as const;

export const CASE_OPERATIONS = {
  annualVolumeLakhDoses: 12.0, // [CASE_DATA]
  annualShipments: 12000, // [CASE_DATA]
  normalCapacityLakhDoses: 13.5, // [CASE_DATA]
  peakPeriodCapacityLakhDoses: 12.5, // [CASE_DATA]
  potentialAdditionalDemandLakhDoses: 4.0, // [CASE_DATA]
  existingExcursionRatePct: 4.8, // [CASE_DATA]
  recordedExcursionShipments: 576, // [CASE_DATA] (4.8% of 12,000)
  avgAlarmAckMinutes: 38, // [CASE_DATA]
  avgInvestigationClosureDays: 3.2, // [CASE_DATA]
  // Derived metrics
  derivedPeakUtilizationPct: 96.0, // 12.0 / 12.5
  derivedNormalUtilizationPct: 88.89, // 12.0 / 13.5
  derivedTotalForecastDemandLakhDoses: 16.0, // 12.0 + 4.0
  derivedPeakCapacityGapLakhDoses: 3.5, // 16.0 - 12.5
  derivedNormalCapacityGapLakhDoses: 2.5, // 16.0 - 13.5
  derivedGrowthPct: 33.33, // 4.0 / 12.0
  derivedAvgDosesPerShipment: 100, // 1,200,000 / 12,000
} as const;

export const CASE_ZONES: ZoneBaseline[] = [
  {
    id: 'pune_mumbai',
    name: 'Pune–Mumbai',
    corridorLabel: 'Western Industrial & Port Corridor',
    existingDosesLakh: 6.0,
    additionalDosesLakh: 0.8,
    shareOfAdditionalPct: 20.0,
    existingServiceNote: 'Anchored by existing Pune central hub; high frequency expressway transit.',
    hubStrategyNote: 'Incremental +0.8L demand can be absorbed with scheduling & peak fleet balancing.',
    coordinates: { lat: 18.85, lon: 73.32 },
  },
  {
    id: 'nashik_aurangabad',
    name: 'Nashik–Aurangabad',
    corridorLabel: 'North-Central & Marathwada Corridor',
    existingDosesLakh: 3.6,
    additionalDosesLakh: 1.2,
    shareOfAdditionalPct: 30.0,
    existingServiceNote: 'Served via regional cross-docking relays (exact sub-facilities unspecified in case).',
    hubStrategyNote: 'Moderate +1.2L growth; candidate for qualified partner relay + telemetry enforcement.',
    coordinates: { lat: 19.92, lon: 74.56 },
  },
  {
    id: 'nagpur_vidarbha',
    name: 'Nagpur–Vidarbha',
    corridorLabel: 'Eastern Long-Haul Corridor',
    existingDosesLakh: 2.4,
    additionalDosesLakh: 2.0,
    shareOfAdditionalPct: 50.0,
    existingServiceNote: 'Long-haul transit from Pune (>700 km); highest ambient heat & excursion exposure.',
    hubStrategyNote: 'Accounts for 50% of additional demand (+2.0L); primary rationale for hybrid regional hub.',
    coordinates: { lat: 21.1458, lon: 79.0882 },
  },
];

export const CASE_STRATEGIC_ALTERNATIVES: StrategicAlternative[] = [
  {
    id: 'owned',
    name: 'Owned Network Expansion',
    capexCrore: 8.5,
    capexProvenance: 'CASE_DATA',
    statedPremiumPct: null,
    summary: '₹8.50 Cr initial capital outlay for company-owned regional cold hubs and reefer fleet.',
    keyRisk: 'Consumes 85% of the ₹10.0 Cr ceiling upfront; high fixed cost under demand shortfall.',
    proposedRole: 'High control, low capital flexibility.',
  },
  {
    id: 'outsourced',
    name: 'Outsourced Expansion',
    capexCrore: 0.0,
    capexProvenance: 'CASE_DATA',
    statedPremiumPct: 22.0,
    summary: 'Zero stated initial CapEx; +22% premium over current zone-level distribution costs.',
    keyRisk: 'Margin compression on incremental volume and dependency on 3PL cold-chain compliance.',
    proposedRole: 'Zero CapEx bridge, vulnerable to quality & cost variance.',
  },
  {
    id: 'hybrid',
    name: 'Hybrid Network (Staged)',
    capexCrore: 4.8,
    capexProvenance: 'CASE_DATA',
    statedPremiumPct: null,
    summary: '₹4.80 Cr initial capital investment combining targeted Nagpur–Vidarbha hub capacity with qualified partner spokes.',
    keyRisk: 'Requires strict partner qualification gates & telemetry integration.',
    proposedRole: 'Testable adaptive hypothesis preserving ₹5.20 Cr capital headroom.',
  },
];

export const SLA_COMPARISON = {
  legacy: {
    label: 'Legacy Operating Baseline',
    provenanceNote: 'Case-reported averages & contractual gaps',
    alarmAckMinutes: { value: 38, unit: 'min', provenance: 'CASE_DATA' as const },
    investigationClosureDays: { value: 3.2, unit: 'working days', provenance: 'CASE_DATA' as const },
    tempRecordCompletenessPct: { value: 94, unit: '%', provenance: 'CASE_DATA' as const },
    deliveryConfirmationHours: { value: 24, unit: 'hours (legacy SLA)', provenance: 'CASE_DATA' as const },
  },
  vitaTarget: {
    label: 'Proposed VITA Target Workflow',
    provenanceNote: 'Proposed operational & contractual readiness targets (not measured actuals)',
    alarmAckMinutes: { value: 15, unit: 'min max', provenance: 'TARGET' as const },
    investigationClosureDays: { value: 2.0, unit: 'working days max', provenance: 'TARGET' as const },
    tempRecordCompletenessPct: { value: 100, unit: '%', provenance: 'TARGET' as const },
    deliveryConfirmationHours: { value: 2, unit: 'hours max', provenance: 'TARGET' as const },
  },
} as const;
