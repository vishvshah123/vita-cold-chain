import { CASE_FINANCIALS, CASE_OPERATIONS, CASE_STRATEGIC_ALTERNATIVES } from '../config/caseData';
import type {
  FinancialScenarioMode,
  InfrastructurePosture,
  StrategicOptionId,
} from '../config/types';

export interface ResearchFinancialSchema {
  schemaVersion: string;
  label: string;
  annualBaseRevenueCrore: number;
  annualBaseOpexCrore: number;
  baseVolumeLakhDoses: number;
  peakPeriodCapacityLakhDoses: number;
  potentialAdditionalDemandLakhDoses: number;
  investmentCeilingCrore: number;
  costOfCapitalPct: number;
  outsourcingPremiumPct: number;
  ownedCapexCrore: number;
  hybridCapexCrore: number;
  leaseAnnualCostCrore?: number;
  partnerReserveFeeCrore?: number;
}

export const OFFICIAL_RESEARCH_SCHEMA: ResearchFinancialSchema = {
  schemaVersion: '1.0',
  label: 'Official Case Baseline (The Cold Chain Dilemma)',
  annualBaseRevenueCrore: CASE_FINANCIALS.annualRevenueCrore,
  annualBaseOpexCrore: CASE_FINANCIALS.annualOpexCrore,
  baseVolumeLakhDoses: CASE_OPERATIONS.annualVolumeLakhDoses,
  peakPeriodCapacityLakhDoses: CASE_OPERATIONS.peakPeriodCapacityLakhDoses,
  potentialAdditionalDemandLakhDoses: CASE_OPERATIONS.potentialAdditionalDemandLakhDoses,
  investmentCeilingCrore: CASE_FINANCIALS.strategicInvestmentCeilingCrore,
  costOfCapitalPct: CASE_FINANCIALS.costOfCapitalPct,
  outsourcingPremiumPct: 22,
  ownedCapexCrore: 8.5,
  hybridCapexCrore: 4.8,
  leaseAnnualCostCrore: 1.45,
  partnerReserveFeeCrore: 0.45,
};

export const SCENARIO_S_RESEARCH_SCHEMA: ResearchFinancialSchema = {
  schemaVersion: '1.0',
  label: 'Scenario S — Payload-Controlled Research Sensitivity (Rent Wheels, Earn Infrastructure)',
  annualBaseRevenueCrore: 18.0,
  annualBaseOpexCrore: 16.8,
  baseVolumeLakhDoses: 12.0,
  peakPeriodCapacityLakhDoses: 12.5,
  potentialAdditionalDemandLakhDoses: 4.0,
  investmentCeilingCrore: 10.0,
  costOfCapitalPct: 13.0,
  outsourcingPremiumPct: 18, // Illustrative negotiated 3PL wheel-renting premium under multi-year commitment
  ownedCapexCrore: 8.5,
  hybridCapexCrore: 3.6, // Illustrative phased Nagpur cross-dock + VIP pack-out pool before full ownership
  leaseAnnualCostCrore: 1.15,
  partnerReserveFeeCrore: 0.35,
};

export interface InvestmentInputs {
  scenarioMode: FinancialScenarioMode;
  customResearchSchema: ResearchFinancialSchema | null;
  selectedOption: StrategicOptionId;
  demandRealizationPct: number;
  manufacturerCommitmentPct: number;
  revenuePerDoseInr: number;
  partnerReliabilityPct: number;
  outsourcingPremiumPct: number;
  capexOverrideCrore: number | null;
  additionalOpexCrore: number;
  emergencyCapacityBufferPct: number;
  implementationDelayMonths: number;
  enableIllustrativeDcfAssumptions: boolean;
}

export const DEFAULT_INVESTMENT_INPUTS: InvestmentInputs = {
  scenarioMode: 'OFFICIAL',
  customResearchSchema: null,
  selectedOption: 'hybrid',
  demandRealizationPct: 100,
  manufacturerCommitmentPct: 75,
  revenuePerDoseInr: CASE_FINANCIALS.derivedBlendedRevenuePerDoseInr,
  partnerReliabilityPct: 94,
  outsourcingPremiumPct: 22,
  capexOverrideCrore: null,
  additionalOpexCrore: 2.1,
  emergencyCapacityBufferPct: 12,
  implementationDelayMonths: 3,
  enableIllustrativeDcfAssumptions: false,
};

export interface StageGateResult {
  stage: number;
  name: string;
  status: 'PASS' | 'CONDITIONAL' | 'BLOCKED';
  rationale: string;
}

export interface OptionComparisonRow {
  optionId: StrategicOptionId;
  name: string;
  capexCrore: number;
  withinCeiling: boolean;
  effectivePeakCapacityLakh: number;
  capacityShortfallLakh: number;
  utilizationPct: number;
  incrementalOpexCrore: number;
  illustrativeAnnualContributionCrore: number;
  feasibilityRating: 'FEASIBLE' | 'STRAINED' | 'HIGH_RISK';
}

export interface InvestmentOutputs {
  activeSchemaLabel: string;
  expectedAdditionalVolumeLakh: number;
  expectedTotalVolumeLakh: number;
  incrementalRevenueCrore: number;
  totalProjectedRevenueCrore: number;
  activeCapexCrore: number;
  ceilingRemainingCrore: number;
  withinStrategicCeiling: boolean;
  annualizedCapitalChargeCrore: number;
  effectivePeakCapacityLakh: number;
  capacityUtilizationPct: number;
  capacityShortfallLakh: number;
  recommendedStrategy: StrategicOptionId;
  recommendedPosture: InfrastructurePosture;
  postureTitle: string;
  recommendationRationale: string;
  underlyingCalculations: string[];
  requiredCommercialCommitments: string[];
  requiredQualityConditions: string[];
  stageGates: StageGateResult[];
  comparisons: OptionComparisonRow[];
  missingNpvInputs: string[];
  illustrativeSimplePaybackYears: number | null;
}

export function parseResearchJson(rawJson: string): {
  ok: boolean;
  schema?: ResearchFinancialSchema;
  error?: string;
} {
  try {
    const parsed = JSON.parse(rawJson) as Partial<ResearchFinancialSchema>;
    const requiredKeys: Array<keyof ResearchFinancialSchema> = [
      'annualBaseRevenueCrore',
      'annualBaseOpexCrore',
      'baseVolumeLakhDoses',
      'peakPeriodCapacityLakhDoses',
      'potentialAdditionalDemandLakhDoses',
      'investmentCeilingCrore',
      'costOfCapitalPct',
      'outsourcingPremiumPct',
      'ownedCapexCrore',
      'hybridCapexCrore',
    ];
    for (const k of requiredKeys) {
      if (typeof parsed[k] !== 'number' || Number.isNaN(parsed[k])) {
        return { ok: false, error: `Missing or non-numeric required field: ${k}` };
      }
    }
    return {
      ok: true,
      schema: {
        schemaVersion: String(parsed.schemaVersion ?? '1.0'),
        label: String(parsed.label ?? 'Imported Research Financial JSON'),
        annualBaseRevenueCrore: parsed.annualBaseRevenueCrore!,
        annualBaseOpexCrore: parsed.annualBaseOpexCrore!,
        baseVolumeLakhDoses: parsed.baseVolumeLakhDoses!,
        peakPeriodCapacityLakhDoses: parsed.peakPeriodCapacityLakhDoses!,
        potentialAdditionalDemandLakhDoses: parsed.potentialAdditionalDemandLakhDoses!,
        investmentCeilingCrore: parsed.investmentCeilingCrore!,
        costOfCapitalPct: parsed.costOfCapitalPct!,
        outsourcingPremiumPct: parsed.outsourcingPremiumPct!,
        ownedCapexCrore: parsed.ownedCapexCrore!,
        hybridCapexCrore: parsed.hybridCapexCrore!,
        leaseAnnualCostCrore: parsed.leaseAnnualCostCrore ?? 1.25,
        partnerReserveFeeCrore: parsed.partnerReserveFeeCrore ?? 0.4,
      },
    };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Invalid JSON syntax' };
  }
}

export function getActiveSchema(inputs: InvestmentInputs): ResearchFinancialSchema {
  if (inputs.scenarioMode === 'CUSTOM_RESEARCH_JSON' && inputs.customResearchSchema) {
    return inputs.customResearchSchema;
  }
  if (inputs.scenarioMode === 'SCENARIO_S') {
    return SCENARIO_S_RESEARCH_SCHEMA;
  }
  return OFFICIAL_RESEARCH_SCHEMA;
}

export function calculateInvestmentModel(inputs: InvestmentInputs): InvestmentOutputs {
  const schema = getActiveSchema(inputs);
  const additionalPotential = schema.potentialAdditionalDemandLakhDoses;
  const baseVolume = schema.baseVolumeLakhDoses;
  const basePeakCapacity = schema.peakPeriodCapacityLakhDoses;
  const ceiling = schema.investmentCeilingCrore;
  const coc = schema.costOfCapitalPct / 100;

  const delayFactor = Math.max(0.25, 1 - inputs.implementationDelayMonths / 18);
  const expectedAdditionalVolumeLakh = Number(
    (additionalPotential * (inputs.demandRealizationPct / 100) * delayFactor).toFixed(2)
  );
  const expectedTotalVolumeLakh = Number((baseVolume + expectedAdditionalVolumeLakh).toFixed(2));

  const incrementalRevenueCrore = Number(
    ((expectedAdditionalVolumeLakh * inputs.revenuePerDoseInr) / 100).toFixed(2)
  );
  const totalProjectedRevenueCrore = Number(
    (schema.annualBaseRevenueCrore + incrementalRevenueCrore).toFixed(2)
  );

  const baseZoneUnitOpex = (schema.annualBaseOpexCrore * 100) / Math.max(0.1, schema.baseVolumeLakhDoses);

  const comparisons: OptionComparisonRow[] = CASE_STRATEGIC_ALTERNATIVES.map((alt) => {
    const schemaCapex =
      alt.id === 'owned'
        ? schema.ownedCapexCrore
        : alt.id === 'hybrid'
        ? schema.hybridCapexCrore
        : 0;

    const capex =
      alt.id === inputs.selectedOption && inputs.capexOverrideCrore !== null
        ? inputs.capexOverrideCrore
        : schemaCapex;

    const bufferMultiplier = 1 - inputs.emergencyCapacityBufferPct / 100;
    let addedPeakLakh = 0;
    let opexCrore = 0;

    if (alt.id === 'owned') {
      addedPeakLakh = 4.8 * bufferMultiplier;
      opexCrore = (expectedAdditionalVolumeLakh * baseZoneUnitOpex * 0.85) / 100 + inputs.additionalOpexCrore * 1.25;
    } else if (alt.id === 'outsourced') {
      const reliabilityFactor = inputs.partnerReliabilityPct / 100;
      addedPeakLakh = 4.2 * reliabilityFactor * bufferMultiplier;
      const outsourcedUnitCost = baseZoneUnitOpex * (1 + inputs.outsourcingPremiumPct / 100);
      opexCrore = (expectedAdditionalVolumeLakh * outsourcedUnitCost) / 100 + inputs.additionalOpexCrore * 0.45;
    } else {
      const reliabilityFactor = 0.5 + 0.5 * (inputs.partnerReliabilityPct / 100);
      addedPeakLakh = 4.4 * reliabilityFactor * bufferMultiplier;
      const hybridUnitCost = baseZoneUnitOpex * (1 + (inputs.outsourcingPremiumPct * 0.35) / 100);
      opexCrore = (expectedAdditionalVolumeLakh * hybridUnitCost * 0.92) / 100 + inputs.additionalOpexCrore;
    }

    const effectivePeakCapacityLakh = Number((basePeakCapacity + addedPeakLakh).toFixed(2));
    const capacityShortfallLakh = Number(
      Math.max(0, expectedTotalVolumeLakh - effectivePeakCapacityLakh).toFixed(2)
    );
    const utilizationPct = Number(
      Math.min(130, (expectedTotalVolumeLakh / Math.max(0.1, effectivePeakCapacityLakh)) * 100).toFixed(1)
    );
    const capitalCharge = capex * coc;
    const contribution = Number((incrementalRevenueCrore - opexCrore - capitalCharge).toFixed(2));

    const withinCeiling = capex <= ceiling;
    let feasibilityRating: 'FEASIBLE' | 'STRAINED' | 'HIGH_RISK' = 'FEASIBLE';
    if (!withinCeiling || capacityShortfallLakh > 0.7 || contribution < -0.5) {
      feasibilityRating = 'HIGH_RISK';
    } else if (capacityShortfallLakh > 0 || contribution < 0 || inputs.partnerReliabilityPct < 88) {
      feasibilityRating = 'STRAINED';
    }

    return {
      optionId: alt.id,
      name: alt.name,
      capexCrore: Number(capex.toFixed(2)),
      withinCeiling,
      effectivePeakCapacityLakh,
      capacityShortfallLakh,
      utilizationPct,
      incrementalOpexCrore: Number(opexCrore.toFixed(2)),
      illustrativeAnnualContributionCrore: contribution,
      feasibilityRating,
    };
  });

  const activeRow = comparisons.find((c) => c.optionId === inputs.selectedOption) ?? comparisons[2];

  // Dynamic 4-posture infrastructure decision logic ("Own the payload. Rent the wheels. Earn the infrastructure.")
  let recommendedStrategy: StrategicOptionId = 'hybrid';
  let recommendedPosture: InfrastructurePosture = 'RESERVE_PARTNER_CAPACITY';
  let postureTitle = 'Reserve Qualified Partner Capacity (Rent Wheels + Own Payload)';
  let recommendationRationale =
    'Current commitment and reliability support reserving qualified 3PL reefer slots with VITA-owned passive shippers before releasing permanent hub CapEx.';

  if (inputs.demandRealizationPct < 55 || inputs.manufacturerCommitmentPct < 50) {
    recommendedStrategy = 'outsourced';
    recommendedPosture = 'CONTINUE_OUTSOURCING';
    postureTitle = 'Continue Variable Outsourcing (Defer Fixed CapEx)';
    recommendationRationale =
      'Realized demand or contracted floor commitment is below threshold; retain variable outsourced transport with VITA payload loggers.';
  } else if (
    inputs.demandRealizationPct >= 100 &&
    inputs.manufacturerCommitmentPct >= 85 &&
    inputs.partnerReliabilityPct < 86
  ) {
    recommendedStrategy = 'owned';
    recommendedPosture = 'EVALUATE_OWNERSHIP';
    postureTitle = 'Evaluate Owned Infrastructure (Subject to Board CapEx Gate)';
    recommendationRationale =
      'High contracted demand paired with sub-86% 3PL reliability justifies evaluating owned cold-hub and fleet assets within the ₹10 Cr ceiling.';
  } else if (inputs.demandRealizationPct >= 80 && inputs.manufacturerCommitmentPct >= 70) {
    recommendedStrategy = 'hybrid';
    recommendedPosture = 'LEASE_INFRASTRUCTURE';
    postureTitle = 'Lease Modular Hub Infrastructure + Rent Partner Wheels';
    recommendationRationale =
      'Sufficient volume commitment (≥70%) supports leasing modular Nagpur–Vidarbha staging capacity while renting qualified 3PL wheels.';
  }

  const underlyingCalculations = [
    `Expected Addl. Volume = ${additionalPotential.toFixed(1)}L × ${inputs.demandRealizationPct}% × ${delayFactor.toFixed(2)} delay factor = ${expectedAdditionalVolumeLakh.toFixed(2)}L doses`,
    `Incremental Revenue = (${expectedAdditionalVolumeLakh.toFixed(2)}L × ₹${inputs.revenuePerDoseInr}/dose) / 100 = ₹${incrementalRevenueCrore.toFixed(2)} Cr`,
    `Blended Base Unit OpEx = (₹${schema.annualBaseOpexCrore.toFixed(2)} Cr × 100) / ${baseVolume.toFixed(1)}L = ₹${baseZoneUnitOpex.toFixed(1)}/dose`,
    `Annual Capital Charge = ₹${activeRow.capexCrore.toFixed(2)} Cr × ${schema.costOfCapitalPct}% CoC = ₹${(activeRow.capexCrore * coc).toFixed(2)} Cr/yr`,
  ];

  const requiredCommercialCommitments = [
    `Minimum ${inputs.manufacturerCommitmentPct}% contracted manufacturer volume floor (target ≥70% before CapEx release)`,
    `Written 24h receiving-appointment & ≤2h POD turnaround SLAs with Nagpur–Vidarbha hospital consignees`,
  ];

  const requiredQualityConditions = [
    '100% VITA-owned independent payload logger deployment across all rented 3PL vehicles',
    'Zero active critical quality failures (calibration / audit) on assigned partner fleet',
    'Pre-qualified 72h/96h VIP pack-outs with enforced 60%/80% contingency trigger rules',
  ];

  const stageGates: StageGateResult[] = [
    {
      stage: 1,
      name: 'Contract negotiation',
      status: inputs.manufacturerCommitmentPct >= 65 ? 'PASS' : inputs.manufacturerCommitmentPct >= 45 ? 'CONDITIONAL' : 'BLOCKED',
      rationale:
        inputs.manufacturerCommitmentPct >= 65
          ? `${inputs.manufacturerCommitmentPct}% minimum volume commitment meets ≥65% threshold.`
          : `Commitment (${inputs.manufacturerCommitmentPct}%) below 65% floor; downside risk unhedged.`,
    },
    {
      stage: 2,
      name: 'Partner qualification',
      status: inputs.partnerReliabilityPct >= 92 ? 'PASS' : inputs.partnerReliabilityPct >= 85 ? 'CONDITIONAL' : 'BLOCKED',
      rationale:
        inputs.partnerReliabilityPct >= 92
          ? `Qualified partner reliability at ${inputs.partnerReliabilityPct}% (≥92% gate).`
          : `Partner reliability (${inputs.partnerReliabilityPct}%) requires remediation/backup before spoke reliance.`,
    },
    {
      stage: 3,
      name: 'Pilot deployment',
      status: inputs.implementationDelayMonths <= 4 ? 'PASS' : inputs.implementationDelayMonths <= 7 ? 'CONDITIONAL' : 'BLOCKED',
      rationale:
        inputs.implementationDelayMonths <= 4
          ? `${inputs.implementationDelayMonths}-month mobilization preserves peak-season readiness.`
          : `${inputs.implementationDelayMonths}-month delay erodes Year-1 peak demand capture.`,
    },
    {
      stage: 4,
      name: 'Demand validation',
      status: inputs.demandRealizationPct >= 70 ? 'PASS' : inputs.demandRealizationPct >= 50 ? 'CONDITIONAL' : 'BLOCKED',
      rationale:
        inputs.demandRealizationPct >= 70
          ? `${expectedAdditionalVolumeLakh}L realized growth validates Nagpur–Vidarbha hub economics.`
          : `Only ${expectedAdditionalVolumeLakh}L growth realized; defer permanent hub CapEx.`,
    },
    {
      stage: 5,
      name: 'Capital release',
      status:
        activeRow.withinCeiling && inputs.manufacturerCommitmentPct >= 70 && inputs.demandRealizationPct >= 70
          ? 'PASS'
          : !activeRow.withinCeiling
          ? 'BLOCKED'
          : 'CONDITIONAL',
      rationale: !activeRow.withinCeiling
        ? `CapEx ₹${activeRow.capexCrore} Cr breaches ₹${ceiling.toFixed(2)} Cr strategic ceiling.`
        : inputs.manufacturerCommitmentPct >= 70 && inputs.demandRealizationPct >= 70
        ? `CapEx ₹${activeRow.capexCrore} Cr authorized within ₹${ceiling.toFixed(1)} Cr ceiling.`
        : 'Hold Tranche-2 capital release until commitment ≥70% and demand ≥70%.',
    },
    {
      stage: 6,
      name: 'Regional expansion',
      status:
        activeRow.capacityShortfallLakh <= 0.1 && activeRow.illustrativeAnnualContributionCrore > 0
          ? 'PASS'
          : activeRow.capacityShortfallLakh <= 0.6
          ? 'CONDITIONAL'
          : 'BLOCKED',
      rationale:
        activeRow.capacityShortfallLakh <= 0.1
          ? `Peak capacity (${activeRow.effectivePeakCapacityLakh}L) covers ${expectedTotalVolumeLakh}L demand.`
          : `Capacity shortfall of ${activeRow.capacityShortfallLakh}L remains under current configuration.`,
    },
  ];

  const missingNpvInputs: string[] = [
    'Zone-level baseline cost breakdown (Pune–Mumbai vs Nashik–Aurangabad vs Nagpur–Vidarbha)',
    'Asset useful life, depreciation schedule, and terminal salvage value for cold hubs & reefer trucks',
    'Corporate tax rate, working capital days, and multi-year ramp curve (Years 2–5)',
  ];

  let illustrativeSimplePaybackYears: number | null = null;
  if (inputs.enableIllustrativeDcfAssumptions && activeRow.capexCrore > 0) {
    const netPreInterest = incrementalRevenueCrore - activeRow.incrementalOpexCrore;
    if (netPreInterest > 0.05) {
      illustrativeSimplePaybackYears = Number((activeRow.capexCrore / netPreInterest).toFixed(1));
    }
  }

  return {
    activeSchemaLabel: schema.label,
    expectedAdditionalVolumeLakh,
    expectedTotalVolumeLakh,
    incrementalRevenueCrore,
    totalProjectedRevenueCrore,
    activeCapexCrore: activeRow.capexCrore,
    ceilingRemainingCrore: Number((ceiling - activeRow.capexCrore).toFixed(2)),
    withinStrategicCeiling: activeRow.withinCeiling,
    annualizedCapitalChargeCrore: Number((activeRow.capexCrore * coc).toFixed(2)),
    effectivePeakCapacityLakh: activeRow.effectivePeakCapacityLakh,
    capacityUtilizationPct: activeRow.utilizationPct,
    capacityShortfallLakh: activeRow.capacityShortfallLakh,
    recommendedStrategy,
    recommendedPosture,
    postureTitle,
    recommendationRationale,
    underlyingCalculations,
    requiredCommercialCommitments,
    requiredQualityConditions,
    stageGates,
    comparisons,
    missingNpvInputs,
    illustrativeSimplePaybackYears,
  };
}
