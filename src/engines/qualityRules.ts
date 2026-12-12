import type {
  BatchRecord,
  IncidentRecord,
  PartnerScorecard,
  QADisposition,
  ShipmentRecord,
} from '../config/types';

export interface PartnerEvaluation {
  aggregateScore: number;
  computedStatus: 'QUALIFIED' | 'CONDITIONAL' | 'BLOCKED_CRITICAL_FAILURE';
  eligibleToHaul: boolean;
  blockingReason: string | null;
}

export function evaluatePartnerQualification(partner: PartnerScorecard): PartnerEvaluation {
  const values = Object.values(partner.criteria);
  const aggregateScore = Number((values.reduce((sum, v) => sum + v, 0) / values.length).toFixed(1));

  // Hard quality rule: critical failure blocks approval regardless of aggregate score
  if (partner.criticalQualityFailure && partner.criticalQualityFailure.trim().length > 0) {
    return {
      aggregateScore,
      computedStatus: 'BLOCKED_CRITICAL_FAILURE',
      eligibleToHaul: false,
      blockingReason: `CRITICAL FAILURE BLOCK: ${partner.criticalQualityFailure}`,
    };
  }

  // Calibration or monitoring below 70 is also treated as an automatic quality block
  if (partner.criteria.calibration < 70 || partner.criteria.temperatureMonitoring < 70) {
    return {
      aggregateScore,
      computedStatus: 'BLOCKED_CRITICAL_FAILURE',
      eligibleToHaul: false,
      blockingReason:
        'CRITICAL FAILURE BLOCK: Temperature monitoring or probe calibration below minimum 70% threshold.',
    };
  }

  if (aggregateScore >= 88) {
    return {
      aggregateScore,
      computedStatus: 'QUALIFIED',
      eligibleToHaul: true,
      blockingReason: null,
    };
  }

  return {
    aggregateScore,
    computedStatus: 'CONDITIONAL',
    eligibleToHaul: true,
    blockingReason: 'Conditional eligibility: requires corrective action plan & VITA independent logger.',
  };
}

export function canAllocateBatch(batch: BatchRecord): { allowed: boolean; reason: string } {
  if (batch.status === 'QUARANTINED' || batch.status === 'REJECTED') {
    return {
      allowed: false,
      reason: `Batch ${batch.batchId} is ${batch.status}. Quality Rules Engine blocks allocation for delivery.`,
    };
  }
  const remaining = batch.dosesTotal - batch.dosesAllocated;
  if (remaining <= 0) {
    return {
      allowed: false,
      reason: `Batch ${batch.batchId} has 0 unallocated doses remaining.`,
    };
  }
  return {
    allowed: true,
    reason: `${remaining.toLocaleString()} doses available under FEFO rank #${batch.fefoRank}.`,
  };
}

export interface QADScoreResult {
  qadPassed: boolean;
  rawChecksPassed: number;
  rawTotalChecks: 7;
  rawPercentage: number;
  overriddenByMandatoryFailure: boolean;
  mandatoryFailureReasons: string[];
  checks: {
    onTimeDelivery: boolean;
    completeTemperatureRecords: boolean;
    validLoggerCalibration: boolean;
    signedHandover: boolean;
    requiredQualityDisposition: boolean;
    batchTraceability: boolean;
    deliveryConfirmation: boolean;
  };
  verdictLabel: 'QAD_PASS' | 'QAD_FAIL_MANDATORY_OVERRIDE' | 'QAD_FAIL';
  summary: string;
}

/**
 * Per-shipment 7-point Quality-Assured Delivery (QAD) score.
 * Mandatory quality failures override aggregate performance score.
 * Historical QAD baseline is NOT fabricated.
 */
export function evaluateQualityAssuredDelivery(shipment: ShipmentRecord): QADScoreResult {
  const onTimeDelivery = shipment.etaMinutes <= 540 && shipment.status !== 'QUARANTINED_REJECTED';
  const completeTemperatureRecords = shipment.recordCompletenessPct >= 100 && shipment.loggerConnected;
  const validLoggerCalibration = shipment.loggerCalibrated;
  const signedHandover = shipment.signedHandover;
  const requiredQualityDisposition =
    shipment.disposition === 'QUARANTINE_REJECT' || shipment.disposition === 'CONTINUED_HOLD'
      ? false
      : !shipment.qaHoldActive || shipment.disposition === 'RELEASE_CONDITIONAL';
  const batchTraceability = Boolean(shipment.batchId && shipment.batchId.trim().length > 0);
  const deliveryConfirmation =
    shipment.deliveryConfirmedWithinHours !== null || shipment.status === 'IN_TRANSIT';

  const checks = {
    onTimeDelivery,
    completeTemperatureRecords,
    validLoggerCalibration,
    signedHandover,
    requiredQualityDisposition,
    batchTraceability,
    deliveryConfirmation,
  };

  const rawChecksPassed = Object.values(checks).filter(Boolean).length;
  const rawPercentage = Number(((rawChecksPassed / 7) * 100).toFixed(1));

  // Mandatory quality gates that cannot be averaged away by high raw scores
  const mandatoryFailureReasons: string[] = [];
  if (!validLoggerCalibration) mandatoryFailureReasons.push('Invalid/expired logger calibration');
  if (!completeTemperatureRecords) mandatoryFailureReasons.push('Incomplete temperature chain records');
  if (!requiredQualityDisposition) {
    mandatoryFailureReasons.push(
      shipment.disposition === 'QUARANTINE_REJECT'
        ? 'Batch rejected under QA disposition'
        : shipment.disposition === 'CONTINUED_HOLD'
        ? 'Shipment remains on Continued QA Hold'
        : 'Pending mandatory QA disposition (temp recovery alone does not release)'
    );
  }
  if (!signedHandover) mandatoryFailureReasons.push('Unsigned custody handover');
  if (!batchTraceability) mandatoryFailureReasons.push('Missing batch traceability');

  const allSevenPassed = rawChecksPassed === 7;
  const overriddenByMandatoryFailure = !allSevenPassed && mandatoryFailureReasons.length > 0 && rawChecksPassed >= 4;
  const qadPassed = allSevenPassed && mandatoryFailureReasons.length === 0;

  let verdictLabel: QADScoreResult['verdictLabel'] = 'QAD_PASS';
  if (!qadPassed) {
    verdictLabel = overriddenByMandatoryFailure ? 'QAD_FAIL_MANDATORY_OVERRIDE' : 'QAD_FAIL';
  }

  const summary = qadPassed
    ? 'Passed all 7 Quality-Assured Delivery gates.'
    : `FAILED (${rawChecksPassed}/7 raw): ${mandatoryFailureReasons.join('; ') || 'Late or unconfirmed delivery'}.`;

  return {
    qadPassed,
    rawChecksPassed,
    rawTotalChecks: 7,
    rawPercentage,
    overriddenByMandatoryFailure,
    mandatoryFailureReasons,
    checks,
    verdictLabel,
    summary,
  };
}

export function canExecuteQADisposition(
  actorRole: string,
  shipment: ShipmentRecord,
  incident: IncidentRecord | undefined,
  requestedDisposition: QADisposition
): { allowed: boolean; reason: string } {
  // Operations AND Commercial users must NEVER release held stock
  if (actorRole !== 'QA_LEAD') {
    return {
      allowed: false,
      reason: `Access Denied (${actorRole}): Operations and commercial users cannot release held stock. Only QA_LEAD is authorised.`,
    };
  }
  if (requestedDisposition === 'PENDING') {
    return { allowed: false, reason: 'Select RELEASE_CONDITIONAL, CONTINUED_HOLD, or QUARANTINE_REJECT.' };
  }
  if (incident && !incident.evidenceCollected) {
    return {
      allowed: false,
      reason: 'Workflow Gate: Complete telemetry evidence collection before QA disposition.',
    };
  }
  if (incident && incident.manufacturerStabilityInput === 'PENDING') {
    return {
      allowed: false,
      reason: 'Workflow Gate: Record manufacturer stability input before final QA disposition.',
    };
  }
  if (
    requestedDisposition === 'RELEASE_CONDITIONAL' &&
    incident?.manufacturerStabilityInput === 'EXCEEDED_STABILITY_BUDGET'
  ) {
    return {
      allowed: false,
      reason: 'Safety Block: Manufacturer stability budget exceeded — conditional release is prohibited.',
    };
  }
  if (
    requestedDisposition === 'RELEASE_CONDITIONAL' &&
    (shipment.payloadTempC > shipment.requiredMaxC || shipment.payloadTempC < shipment.requiredMinC)
  ) {
    return {
      allowed: false,
      reason: 'Cannot release cargo while payload core temperature remains outside +2°C to +8°C.',
    };
  }
  return {
    allowed: true,
    reason: 'Authorised QA Lead verification complete with evidence & manufacturer stability input.',
  };
}
