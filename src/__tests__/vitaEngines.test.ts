import { beforeEach, describe, expect, it } from 'vitest';
import { CASE_FINANCIALS, CASE_OPERATIONS, CASE_ZONES } from '../config/caseData';
import { DEMO_SHIPMENT_ID, INITIAL_BATCHES, INITIAL_PARTNERS } from '../config/scenarios';
import {
  calculateInvestmentModel,
  DEFAULT_INVESTMENT_INPUTS,
  parseResearchJson,
  SCENARIO_S_RESEARCH_SCHEMA,
} from '../engines/financialEngine';
import { evaluatePackoutProtection, PACKOUT_LIBRARY } from '../engines/payloadProtection';
import {
  canAllocateBatch,
  canExecuteQADisposition,
  evaluatePartnerQualification,
  evaluateQualityAssuredDelivery,
} from '../engines/qualityRules';
import { useVitaStore } from '../store/useVitaStore';

describe('VITA Case Data & Provenance Integrity', () => {
  it('matches exact case baseline & derived capacity figures', () => {
    expect(CASE_FINANCIALS.annualRevenueCrore).toBe(18.0);
    expect(CASE_FINANCIALS.annualOperatingProfitCrore).toBe(1.2);
    expect(CASE_FINANCIALS.annualOpexCrore).toBe(16.8);
    expect(CASE_FINANCIALS.strategicInvestmentCeilingCrore).toBe(10.0);
    expect(CASE_FINANCIALS.costOfCapitalPct).toBe(13.0);

    expect(CASE_OPERATIONS.annualVolumeLakhDoses).toBe(12.0);
    expect(CASE_OPERATIONS.derivedPeakUtilizationPct).toBe(96.0);
    expect(CASE_OPERATIONS.derivedPeakCapacityGapLakhDoses).toBe(3.5);

    const existingSum = CASE_ZONES.reduce((s, z) => s + z.existingDosesLakh, 0);
    const addlSum = CASE_ZONES.reduce((s, z) => s + z.additionalDosesLakh, 0);
    expect(existingSum).toBeCloseTo(12.0, 2);
    expect(addlSum).toBeCloseTo(4.0, 2);
    expect(CASE_ZONES.find((z) => z.id === 'nagpur_vidarbha')?.shareOfAdditionalPct).toBe(50.0);
  });
});

describe('Payload Protection & Receiving-Readiness Engines', () => {
  it('never extends qualified window even when temperature is acceptable and flags out-of-profile ambient', () => {
    const vip72 = PACKOUT_LIBRARY.find((p) => p.id === 'PKO-VIP-72')!;
    // 75h consumed > 72h limit, even though payload temp is still +4.5°C
    const expiredEval = evaluatePackoutProtection(vip72, 75, 32, 4.5);
    expect(expiredEval.remainingHours).toBe(0);
    expect(expiredEval.windowExpired).toBe(true);
    expect(expiredEval.consumedPct).toBe(100);

    // Ambient +38°C exceeds +35°C validated ceiling
    const outOfProfile = evaluatePackoutProtection(vip72, 20, 38, 5.2);
    expect(outOfProfile.outsideValidatedAmbient).toBe(true);

    // 60% & 80% thresholds
    const sixtyPct = evaluatePackoutProtection(vip72, 44, 33, 5.0);
    expect(sixtyPct.contingencyPlanningTriggered).toBe(true);
    expect(sixtyPct.contingencyActivationTriggered).toBe(false);

    const eightyPct = evaluatePackoutProtection(vip72, 58, 33, 5.0);
    expect(eightyPct.contingencyActivationTriggered).toBe(true);
  });

  it('triggers 30m and 60m hospital receiving bay escalations deterministically', () => {
    useVitaStore.getState().restartSimulation(false);
    useVitaStore.getState().triggerHospitalReceivingWait();

    // 1s sim = 1.5 wait minutes -> 22s = 33 min wait (>30m)
    for (let i = 0; i < 22; i++) useVitaStore.getState().tick(1);
    expect(useVitaStore.getState().receivingBay.driverDispatcherEscalated).toBe(true);
    expect(useVitaStore.getState().receivingBay.customerAdminEscalated).toBe(false);

    // +20s -> 63 min wait (>60m)
    for (let i = 0; i < 20; i++) useVitaStore.getState().tick(1);
    expect(useVitaStore.getState().receivingBay.customerAdminEscalated).toBe(true);
  });
});

describe('Dual-Scenario Simulation, 5-Stage QA & QAD Scoring', () => {
  beforeEach(() => {
    useVitaStore.getState().restartSimulation(false);
  });

  it('evolves Legacy and VITA compartment & payload independently from identical start', () => {
    const init = useVitaStore.getState().dualScenario;
    expect(init.legacy.compartmentTempC).toBe(init.vita.compartmentTempC);
    expect(init.legacy.payloadTempC).toBe(init.vita.payloadTempC);

    useVitaStore.getState().injectRefrigerationFault();
    for (let i = 0; i < 40; i++) useVitaStore.getState().tick(1);

    const after = useVitaStore.getState().dualScenario;
    // Compartment rises faster than VITA conditioned VIP payload core
    expect(after.vita.compartmentTempC).toBeGreaterThan(after.vita.payloadTempC);
    // Legacy unconditioned payload rises faster than VITA VIP payload
    expect(after.legacy.payloadTempC).toBeGreaterThan(after.vita.payloadTempC);
  });

  it('blocks Ops & Commercial roles, enforces evidence + stability input, and supports Release/Hold/Reject', () => {
    useVitaStore.getState().injectRefrigerationFault();
    for (let i = 0; i < 42; i++) useVitaStore.getState().tick(1);

    // Activate contingency and cool back inside +2..+8C
    useVitaStore.getState().activateContingencyTransfer();
    for (let i = 0; i < 45; i++) useVitaStore.getState().tick(1);

    const state = useVitaStore.getState();
    const ship = state.shipments.find((s) => s.id === DEMO_SHIPMENT_ID)!;
    const inc = state.incidents[0];
    expect(ship.qaHoldActive).toBe(true); // Never auto-released

    // Both OPS_DISPATCH and COMMERCIAL_LEAD must be blocked
    expect(canExecuteQADisposition('OPS_DISPATCH', ship, inc, 'RELEASE_CONDITIONAL').allowed).toBe(false);
    expect(canExecuteQADisposition('COMMERCIAL_LEAD', ship, inc, 'RELEASE_CONDITIONAL').allowed).toBe(false);

    // QA_LEAD blocked until evidence & stability input recorded
    expect(canExecuteQADisposition('QA_LEAD', ship, inc, 'RELEASE_CONDITIONAL').allowed).toBe(false);

    state.collectIncidentEvidence(inc.id);
    state.setManufacturerStabilityInput(inc.id, 'EXCEEDED_STABILITY_BUDGET');
    const updatedInc = useVitaStore.getState().incidents[0];
    // Cannot release if manufacturer stability budget exceeded
    expect(canExecuteQADisposition('QA_LEAD', ship, updatedInc, 'RELEASE_CONDITIONAL').allowed).toBe(false);

    // Can place Continued Hold or Reject
    useVitaStore.getState().setActiveActorRole('QA_LEAD');
    const holdRes = useVitaStore.getState().executeQaDisposition(inc.id, 'CONTINUED_HOLD', 'Awaiting secondary assay');
    expect(holdRes.ok).toBe(true);
    expect(useVitaStore.getState().shipments.find((s) => s.id === DEMO_SHIPMENT_ID)!.disposition).toBe('CONTINUED_HOLD');
  });

  it('overrides raw QAD score when mandatory calibration or disposition fails', () => {
    const baseShip = useVitaStore.getState().shipments.find((s) => s.id === 'VLL-SIM-104')!;
    expect(evaluateQualityAssuredDelivery(baseShip).qadPassed).toBe(true);

    // Fail ONLY calibration (6/7 checks pass -> 85.7% raw, MUST fail QAD via mandatory override)
    const uncalibratedShip = { ...baseShip, loggerCalibrated: false };
    const qad = evaluateQualityAssuredDelivery(uncalibratedShip);
    expect(qad.rawChecksPassed).toBe(6);
    expect(qad.qadPassed).toBe(false);
    expect(qad.verdictLabel).toBe('QAD_FAIL_MANDATORY_OVERRIDE');
  });

  it('enforces partner eligibility inside simulation and blocks quarantined batch allocation', () => {
    const quarantinedBatch = INITIAL_BATCHES.find((b) => b.status === 'QUARANTINED')!;
    expect(canAllocateBatch(quarantinedBatch).allowed).toBe(false);

    // Attempt to assign blocked partner PTR-VIDARBHA-BUDGET to primary shipment
    const res = useVitaStore.getState().assignPartnerToShipment(DEMO_SHIPMENT_ID, 'PTR-VIDARBHA-BUDGET');
    expect(res.ok).toBe(false);
    expect(useVitaStore.getState().auditEvents.some((e) => e.eventType === 'PARTNER_BLOCKED')).toBe(true);

    const blockedPartner = INITIAL_PARTNERS.find((p) => p.id === 'PTR-VIDARBHA-BUDGET')!;
    const ev = evaluatePartnerQualification({
      ...blockedPartner,
      criteria: {
        temperatureMonitoring: 99,
        calibration: 99,
        vehicleQualification: 99,
        documentation: 99,
        staffCompetency: 99,
        contingencyReadiness: 99,
        historicalService: 99,
        auditCompliance: 99,
      },
      criticalQualityFailure: 'Expired NIST calibration',
    });
    expect(ev.computedStatus).toBe('BLOCKED_CRITICAL_FAILURE');
    expect(ev.eligibleToHaul).toBe(false);
  });
});

describe('Capital-Gate Simulator (Official vs Scenario S & Research JSON)', () => {
  it('supports Official vs Scenario S toggle and validates Research JSON schema', () => {
    const official = calculateInvestmentModel(DEFAULT_INVESTMENT_INPUTS);
    const scenS = calculateInvestmentModel({ ...DEFAULT_INVESTMENT_INPUTS, scenarioMode: 'SCENARIO_S' });
    expect(official.activeCapexCrore).toBe(4.8);
    expect(scenS.activeCapexCrore).toBe(3.6);

    const parsed = parseResearchJson(JSON.stringify(SCENARIO_S_RESEARCH_SCHEMA));
    expect(parsed.ok).toBe(true);
    expect(parsed.schema?.hybridCapexCrore).toBe(3.6);

    const invalid = parseResearchJson('{"annualBaseRevenueCrore": "bad"}');
    expect(invalid.ok).toBe(false);
  });
});
