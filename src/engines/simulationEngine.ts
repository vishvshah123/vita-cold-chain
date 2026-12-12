import { DEMO_SHIPMENT_ID } from '../config/scenarios';
import type {
  AuditEvent,
  BatchRecord,
  DoorStatus,
  DualScenarioBranch,
  IncidentRecord,
  QADisposition,
  ReceivingBayState,
  ReceivingReadinessConfig,
  RefrigerationStatus,
  ShipmentRecord,
} from '../config/types';
import {
  DEFAULT_RECEIVING_READINESS_CONFIG,
  evaluatePackoutProtection,
  PACKOUT_LIBRARY,
} from './payloadProtection';

// Deterministic Mulberry32 PRNG for reproducible telemetry jitter
export function createSeededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function formatSimClock(simTimeSec: number): string {
  const totalSec = Math.max(0, Math.floor(simTimeSec));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export interface SimulationTickContext {
  simTimeSec: number;
  seedStep: number;
  shipments: ShipmentRecord[];
  incidents: IncidentRecord[];
  batches: BatchRecord[];
  auditEvents: AuditEvent[];
  dualScenario: {
    legacy: DualScenarioBranch;
    vita: DualScenarioBranch;
  };
  receivingBay: ReceivingBayState;
  receivingRules: ReceivingReadinessConfig;
  faultInjected: boolean;
  customerDelayInjected: boolean;
  contingencyActivated: boolean;
  transferChecklistCompleted: boolean[];
}

export interface SimulationTickResult {
  simTimeSec: number;
  seedStep: number;
  shipments: ShipmentRecord[];
  incidents: IncidentRecord[];
  batches: BatchRecord[];
  auditEvents: AuditEvent[];
  dualScenario: {
    legacy: DualScenarioBranch;
    vita: DualScenarioBranch;
  };
  receivingBay: ReceivingBayState;
  triggeredAudioEvents: Array<
    | 'FAULT_START'
    | 'WARNING_THRESHOLD'
    | 'EXCURSION_ALARM'
    | 'INCIDENT_ASSIGNED'
    | 'ESCALATION_OVERDUE'
    | 'COOLING_RESTORED'
  >;
}

const MAX_TELEMETRY_POINTS = 140;

/**
 * Steps a single thermal system where Truck Compartment Air (cargoTempC) and
 * Insulated Shipper Payload Core (payloadTempC) evolve independently using configurable
 * illustrative thermal transfer equations (NOT a validated thermodynamic model).
 */
function evolveThermalPair(
  compartmentTempC: number,
  payloadTempC: number,
  ambientTempC: number,
  refStatus: RefrigerationStatus,
  doorStatus: DoorStatus,
  isConditionedShipper: boolean,
  packoutWindowExpired: boolean,
  dtSeconds: number,
  noise: number
): { nextCompartmentC: number; nextPayloadC: number } {
  const ambientPull = (ambientTempC - compartmentTempC) * 0.0028;
  const doorPull = doorStatus === 'OPEN' ? 0.11 : 0.0;

  let nextComp = compartmentTempC;
  if (refStatus === 'NORMAL' || refStatus === 'RESTORED') {
    const coolingRate = (4.4 - compartmentTempC) * 0.068;
    nextComp = compartmentTempC + (coolingRate + doorPull + noise * 0.4) * dtSeconds;
  } else if (refStatus === 'CONTINGENCY_ACTIVE') {
    const recoveryRate = (4.4 - compartmentTempC) * 0.1;
    nextComp = compartmentTempC + (recoveryRate + doorPull) * dtSeconds;
  } else {
    const drift = refStatus === 'FAULT' ? 0.092 : 0.058;
    nextComp = compartmentTempC + (drift + ambientPull + doorPull + noise * 0.2) * dtSeconds;
    nextComp = Math.min(14.5, nextComp);
  }
  nextComp = Number(Math.max(2.2, nextComp).toFixed(2));

  // Payload core evolves independently: thermal coupling depends on shipper insulation & coolant
  // Legacy foam or expired window couples strongly to compartment temp; conditioned VIP shipper couples slowly
  const thermalCoupling =
    !isConditionedShipper || packoutWindowExpired
      ? 0.068 // Fast heat ingress into payload core
      : 0.016; // Conditioned VIP + PCM pack thermal inertia buffers payload

  // Coolant sink pulls slightly toward +4.5°C only while conditioned window is active
  const coolantBufferPull =
    isConditionedShipper && !packoutWindowExpired ? (4.5 - payloadTempC) * 0.014 : 0;

  let nextPayload =
    payloadTempC +
    ((nextComp - payloadTempC) * thermalCoupling + coolantBufferPull + noise * 0.12) * dtSeconds;

  // Outside validated ambient profile accelerates envelope bleed
  if (isConditionedShipper && ambientTempC > 35 && nextComp > 8) {
    nextPayload += 0.015 * dtSeconds;
  }

  nextPayload = Number(Math.max(2.2, Math.min(13.8, nextPayload)).toFixed(2));
  return { nextCompartmentC: nextComp, nextPayloadC: nextPayload };
}

export function stepSimulationState(
  ctx: SimulationTickContext,
  dtSeconds: number
): SimulationTickResult {
  const nextSimTime = Number((ctx.simTimeSec + dtSeconds).toFixed(2));
  const nextSeedStep = ctx.seedStep + 1;
  const rng = createSeededRng(42042 + nextSeedStep * 13);
  const triggeredAudioEvents: SimulationTickResult['triggeredAudioEvents'] = [];

  let nextIncidents = ctx.incidents.map((inc) => ({
    ...inc,
    escalationHistory: [...inc.escalationHistory],
    correctiveActions: [...inc.correctiveActions],
  }));
  let nextBatches = ctx.batches.map((b) => ({
    ...b,
    movementHistory: [...b.movementHistory],
  }));
  const newEvents: AuditEvent[] = [];

  // Step Receiving Bay Wait Simulation if arrived & personnel unavailable
  const nextReceivingBay: ReceivingBayState = {
    ...ctx.receivingBay,
    notificationsLog: [...ctx.receivingBay.notificationsLog],
  };

  if (nextReceivingBay.arrivedAtBay && !nextReceivingBay.personnelAvailable) {
    // 1 simulated second = ~1.5 operational dock wait minutes during receiving demonstration
    nextReceivingBay.waitMinutesElapsed = Number(
      (nextReceivingBay.waitMinutesElapsed + dtSeconds * 1.5).toFixed(1)
    );

    const rules = ctx.receivingRules ?? DEFAULT_RECEIVING_READINESS_CONFIG;

    if (
      nextReceivingBay.waitMinutesElapsed >= rules.driverDispatcherEscalationMin &&
      !nextReceivingBay.driverDispatcherEscalated
    ) {
      nextReceivingBay.driverDispatcherEscalated = true;
      nextReceivingBay.notificationsLog.push(
        `+${rules.driverDispatcherEscalationMin}m Wait: Escalated to Driver & VITA Regional Dispatcher.`
      );
      triggeredAudioEvents.push('WARNING_THRESHOLD');
      newEvents.push(
        createAuditEntry(
          ctx.auditEvents.length + newEvents.length,
          nextSimTime,
          DEMO_SHIPMENT_ID,
          'RECEIVING_WAIT',
          'WAITING_AT_BAY',
          'ESCALATED_DISPATCH_30M',
          'VITA-Receiving-Monitor',
          `Hospital dock personnel unavailable for ${rules.driverDispatcherEscalationMin} min.`,
          'Prepare customer admin escalation if dock remains unstaffed at 60 min.'
        )
      );
    }

    if (
      nextReceivingBay.waitMinutesElapsed >= rules.customerAdminEscalationMin &&
      !nextReceivingBay.customerAdminEscalated
    ) {
      nextReceivingBay.customerAdminEscalated = true;
      nextReceivingBay.notificationsLog.push(
        `+${rules.customerAdminEscalationMin}m Wait: Escalated to Hospital Customer Administrator.`
      );
      triggeredAudioEvents.push('ESCALATION_OVERDUE');
      newEvents.push(
        createAuditEntry(
          ctx.auditEvents.length + newEvents.length,
          nextSimTime,
          DEMO_SHIPMENT_ID,
          'RECEIVING_WAIT',
          'ESCALATED_DISPATCH_30M',
          'ESCALATED_ADMIN_60M',
          'VITA-Receiving-Monitor',
          `Hospital dock personnel unavailable for ${rules.customerAdminEscalationMin} min.`,
          'Monitor pack-out consumed % (60% planning / 80% activation).'
        )
      );
    }
  }

  // Step Shipments
  const nextShipments = ctx.shipments.map((ship) => {
    const updated = { ...ship, telemetryHistory: [...ship.telemetryHistory] };

    if (
      updated.status !== 'QUARANTINED_REJECTED' &&
      updated.status !== 'DELIVERED_COMPLIANT' &&
      updated.status !== 'WAITING_AT_BAY' &&
      updated.progressPct < 99.5
    ) {
      const speedPctPerSec = updated.isDemoPrimary ? 0.22 : 0.14;
      updated.progressPct = Math.min(99.5, Number((updated.progressPct + speedPctPerSec * dtSeconds).toFixed(2)));
      updated.etaMinutes = Math.max(12, Math.round(updated.etaMinutes - dtSeconds * 0.6));
    }

    const microNoise = (rng() - 0.5) * 0.04;
    const packout = PACKOUT_LIBRARY.find((p) => p.id === updated.packoutId) ?? PACKOUT_LIBRARY[0];

    if (updated.isDemoPrimary) {
      // Advance pack-out consumed time cleanly (accelerated in demo: 1s sim ~ 0.45h packout consumption when stressed)
      const hoursDelta = updated.refrigerationStatus === 'FAULT' || nextReceivingBay.arrivedAtBay ? dtSeconds * 0.42 : dtSeconds * 0.05;
      updated.packoutConsumedHours = Number((updated.packoutConsumedHours + hoursDelta).toFixed(2));
      const packEval = evaluatePackoutProtection(
        packout,
        updated.packoutConsumedHours,
        updated.ambientTempC,
        updated.payloadTempC,
        ctx.receivingRules
      );

      // Receiving rules 60% / 80% evaluation
      if (packEval.contingencyPlanningTriggered && !nextReceivingBay.contingencyPlanningTriggered) {
        nextReceivingBay.contingencyPlanningTriggered = true;
        nextReceivingBay.notificationsLog.push(
          `60% Qualified Window Consumed (${packEval.consumedPct}%): Contingency relay pre-staged.`
        );
      }

      const thermal = evolveThermalPair(
        updated.cargoTempC,
        updated.payloadTempC,
        updated.ambientTempC,
        updated.refrigerationStatus,
        updated.doorStatus,
        packout.id !== 'PKO-STD-LEGACY',
        packEval.windowExpired,
        dtSeconds,
        microNoise
      );

      updated.cargoTempC = thermal.nextCompartmentC;
      updated.payloadTempC = thermal.nextPayloadC;

      if (
        updated.refrigerationStatus === 'CONTINGENCY_ACTIVE' &&
        updated.cargoTempC <= 5.2 &&
        updated.payloadTempC <= 5.8
      ) {
        updated.refrigerationStatus = 'RESTORED';
        triggeredAudioEvents.push('COOLING_RESTORED');
        newEvents.push(
          createAuditEntry(
            ctx.auditEvents.length + newEvents.length,
            nextSimTime,
            updated.id,
            'REFRIGERATION_RESTORED',
            'CONTINGENCY_ACTIVE',
            'RESTORED (+2°C to +8°C)',
            'Contingency-Reefer-Unit',
            `Compartment ${updated.cargoTempC.toFixed(1)}°C / Payload ${updated.payloadTempC.toFixed(1)}°C. QA Hold remains active.`,
            'Complete evidence & manufacturer stability review before QA disposition.'
          )
        );
      }

      // Warning based on either compartment OR payload approaching +8°C
      const highestProbe = Math.max(updated.cargoTempC, updated.payloadTempC);
      if (highestProbe >= 7.0 && highestProbe <= updated.requiredMaxC && updated.status === 'IN_TRANSIT') {
        updated.status = 'APPROACHING_THRESHOLD';
        triggeredAudioEvents.push('WARNING_THRESHOLD');
        newEvents.push(
          createAuditEntry(
            ctx.auditEvents.length + newEvents.length,
            nextSimTime,
            updated.id,
            'THRESHOLD_WARNING',
            'IN_TRANSIT',
            'APPROACHING_THRESHOLD',
            'VITA-Telemetry-Monitor',
            `Compartment ${updated.cargoTempC.toFixed(1)}°C / Payload ${updated.payloadTempC.toFixed(1)}°C approaching +8.0°C.`,
            'Alert Regional Ops Desk & evaluate contingency activation.'
          )
        );
      }

      // Excursion triggered if payload OR unmitigated compartment breach triggers incident
      if (updated.cargoTempC > updated.requiredMaxC && !updated.qaHoldActive) {
        updated.status = 'QA_HOLD_REQUIRED';
        updated.qaHoldActive = true;
        triggeredAudioEvents.push('EXCURSION_ALARM');
        triggeredAudioEvents.push('INCIDENT_ASSIGNED');

        const existingInc = nextIncidents.find((i) => i.shipmentId === updated.id);
        if (!existingInc) {
          const newInc: IncidentRecord = {
            id: 'INC-2026-042',
            shipmentId: updated.id,
            batchId: updated.batchId,
            createdAtSimSec: nextSimTime,
            acknowledgedAtSimSec: null,
            closedAtSimSec: null,
            severity: 'CRITICAL',
            status: 'OPEN_UNACKNOWLEDGED',
            assignedOwner: 'Vidarbha Corridor Duty Officer',
            peakTempC: updated.cargoTempC,
            peakPayloadTempC: updated.payloadTempC,
            excursionDurationSec: 0,
            rootCause: 'Compressor condenser pressure drop during +34.5°C highway ambient load',
            evidenceCollected: false,
            manufacturerStabilityInput: 'PENDING',
            escalationHistory: [
              `T+${formatSimClock(nextSimTime)}: Excursion detected (Comp +${updated.cargoTempC.toFixed(1)}°C / Payload +${updated.payloadTempC.toFixed(1)}°C). Auto-hold enforced.`,
            ],
            correctiveActions: [],
            qaReviewer: null,
            qaStabilityNotes: null,
            capaId: 'CAPA-VLL-084',
            capaSummary: 'Inspect compressor clutch relay & enforce pre-dispatch condenser check on rented 3PL reefers.',
            finalDisposition: 'PENDING',
          };
          nextIncidents = [newInc, ...nextIncidents];
        }

        newEvents.push(
          createAuditEntry(
            ctx.auditEvents.length + newEvents.length,
            nextSimTime,
            updated.id,
            'EXCURSION_BREACH',
            'APPROACHING_THRESHOLD',
            'QA_HOLD_REQUIRED',
            'VITA-Quality-Gate',
            `Compartment exceeded +8.0°C (${updated.cargoTempC.toFixed(1)}°C); Payload at +${updated.payloadTempC.toFixed(1)}°C. Mandatory QA Hold active.`,
            'Collect evidence, obtain manufacturer stability input, and execute QA Lead disposition.'
          )
        );
      }

      nextIncidents = nextIncidents.map((inc) => {
        if (inc.shipmentId !== updated.id) return inc;
        const copy = { ...inc };
        if (updated.cargoTempC > copy.peakTempC) copy.peakTempC = updated.cargoTempC;
        if (updated.payloadTempC > copy.peakPayloadTempC) copy.peakPayloadTempC = updated.payloadTempC;
        if (updated.cargoTempC > updated.requiredMaxC || updated.payloadTempC > updated.requiredMaxC) {
          copy.excursionDurationSec = Number((copy.excursionDurationSec + dtSeconds).toFixed(1));
        }
        if (
          copy.status === 'OPEN_UNACKNOWLEDGED' &&
          nextSimTime - copy.createdAtSimSec >= 18 &&
          !copy.escalationHistory.some((h) => h.includes('SLA Escalation'))
        ) {
          copy.escalationHistory.push(
            `T+${formatSimClock(nextSimTime)}: SLA Escalation — Unacknowledged >18s sim window; paged QA & Ops Manager.`
          );
          triggeredAudioEvents.push('ESCALATION_OVERDUE');
        }
        return copy;
      });
    } else {
      const pull = (4.5 - updated.cargoTempC) * 0.08;
      updated.cargoTempC = Number((updated.cargoTempC + (pull + microNoise) * dtSeconds).toFixed(2));
      updated.payloadTempC = Number((updated.payloadTempC + (4.4 - updated.payloadTempC) * 0.05 * dtSeconds).toFixed(2));
    }

    const lastPt = updated.telemetryHistory[updated.telemetryHistory.length - 1];
    if (!lastPt || nextSimTime - lastPt.simTimeSec >= 0.9) {
      updated.telemetryHistory.push({
        simTimeSec: nextSimTime,
        timestampLabel: formatSimClock(nextSimTime),
        cargoTempC: updated.cargoTempC,
        payloadTempC: updated.payloadTempC,
        ambientTempC: updated.ambientTempC,
        setpointC: 4.5,
        refrigerationStatus: updated.refrigerationStatus,
        doorStatus: updated.doorStatus,
      });
      if (updated.telemetryHistory.length > MAX_TELEMETRY_POINTS) {
        updated.telemetryHistory.shift();
      }
    }

    return updated;
  });

  // Step Synchronized Dual-Scenario (LEFT Legacy VLL vs RIGHT VITA Payload-Controlled)
  const stepBranch = (
    branch: DualScenarioBranch,
    isVitaBranch: boolean
  ): DualScenarioBranch => {
    const next = {
      ...branch,
      escalationsTriggered: [...branch.escalationsTriggered],
      history: [...branch.history],
    };

    if (ctx.customerDelayInjected || nextReceivingBay.arrivedAtBay) {
      next.receivingWaitMinutes = Number((next.receivingWaitMinutes + dtSeconds * 1.5).toFixed(1));
    }

    // Legacy has no independent contingency activation; VITA reacts at 80% / >=7.0°C or manual contingency
    if (isVitaBranch) {
      const primary = nextShipments.find((s) => s.id === DEMO_SHIPMENT_ID);
      if (primary) {
        next.compartmentTempC = primary.cargoTempC;
        next.payloadTempC = primary.payloadTempC;
        next.refrigerationStatus = primary.refrigerationStatus;
        next.packoutConsumedHours = primary.packoutConsumedHours;
        next.contingencyActivated = ctx.contingencyActivated;
        next.qaHoldActive = primary.qaHoldActive;
        next.disposition = primary.disposition;
      }
    } else {
      // Legacy branch: identical disruption timing (faultInjected), but unmonitored 24h legacy packout & 38m ack delay
      next.refrigerationStatus = ctx.faultInjected ? 'FAULT' : 'NORMAL';
      if (ctx.faultInjected) {
        next.packoutConsumedHours = Number((next.packoutConsumedHours + dtSeconds * 0.45).toFixed(2));
      }
      const expired = next.packoutConsumedHours >= next.packoutQualifiedHours;
      const thermal = evolveThermalPair(
        next.compartmentTempC,
        next.payloadTempC,
        next.ambientTempC,
        next.refrigerationStatus,
        'CLOSED',
        false, // Legacy lacks conditioned VIP + PCM shipper
        expired,
        dtSeconds,
        (rng() - 0.5) * 0.03
      );
      next.compartmentTempC = thermal.nextCompartmentC;
      next.payloadTempC = thermal.nextPayloadC;

      if (next.receivingWaitMinutes >= 38 && !next.escalationsTriggered.includes('38m Legacy Ack Lag')) {
        next.escalationsTriggered.push('38m Legacy Ack Lag (no 30m/60m readiness rule)');
      }
    }

    if (next.payloadTempC > next.peakPayloadTempC) {
      next.peakPayloadTempC = next.payloadTempC;
    }
    if (next.payloadTempC > 8.0) {
      next.excursionOccurred = true;
      next.qaHoldActive = true;
    }

    const lastH = next.history[next.history.length - 1];
    if (!lastH || nextSimTime - lastH.simTimeSec >= 0.9) {
      next.history.push({
        simTimeSec: nextSimTime,
        compartmentTempC: next.compartmentTempC,
        payloadTempC: next.payloadTempC,
      });
      if (next.history.length > MAX_TELEMETRY_POINTS) next.history.shift();
    }

    return next;
  };

  const nextDualScenario = {
    legacy: stepBranch(ctx.dualScenario.legacy, false),
    vita: stepBranch(ctx.dualScenario.vita, true),
  };

  // Sync demo batch location/status
  const primary = nextShipments.find((s) => s.id === DEMO_SHIPMENT_ID);
  if (primary) {
    nextBatches = nextBatches.map((b) => {
      if (b.batchId !== primary.batchId) return b;
      if (primary.disposition === 'QUARANTINE_REJECT') {
        return { ...b, status: 'REJECTED', locationLabel: 'Quarantined Hold — Rejected' };
      }
      if (primary.qaHoldActive && primary.disposition !== 'RELEASE_CONDITIONAL') {
        return { ...b, status: 'QUARANTINED', locationLabel: `QA Hold Active — ${primary.id}` };
      }
      return { ...b, status: 'IN_TRANSIT', locationLabel: `In Transit — ${primary.id}` };
    });
  }

  return {
    simTimeSec: nextSimTime,
    seedStep: nextSeedStep,
    shipments: nextShipments,
    incidents: nextIncidents,
    batches: nextBatches,
    auditEvents: [...ctx.auditEvents, ...newEvents],
    dualScenario: nextDualScenario,
    receivingBay: nextReceivingBay,
    triggeredAudioEvents,
  };
}

export function createAuditEntry(
  existingCount: number,
  simTimeSec: number,
  shipmentId: string,
  eventType: AuditEvent['eventType'],
  previousState: string,
  newState: string,
  responsibleActor: string,
  evidence: string,
  requiredNextAction: string
): AuditEvent {
  return {
    id: `EVT-${String(existingCount + 1).padStart(4, '0')}`,
    timestampIso: new Date(Date.UTC(2026, 11, 12, 8, 30, Math.floor(simTimeSec))).toISOString(),
    simTimeSec,
    shipmentId,
    eventType,
    previousState,
    newState,
    responsibleActor,
    evidence,
    requiredNextAction,
    provenance: 'SIMULATED',
  };
}

export function getPredictedBreachMinutes(
  tempC: number,
  refStatus: RefrigerationStatus,
  doorStatus: DoorStatus
): number | null {
  if (tempC >= 8.0) return 0;
  if (refStatus !== 'FAULT' && refStatus !== 'DEGRADED' && doorStatus !== 'OPEN') return null;
  const ratePerSec = (refStatus === 'FAULT' ? 0.088 : 0.055) + (doorStatus === 'OPEN' ? 0.11 : 0);
  const secondsTo8 = (8.0 - tempC) / ratePerSec;
  return Math.max(1, Math.round((secondsTo8 / 60) * 15));
}

export type { QADisposition };
