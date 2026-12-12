import type { PackoutProfile, ReceivingReadinessConfig } from '../config/types';

export const PACKOUT_LIBRARY: PackoutProfile[] = [
  {
    id: 'PKO-VIP-72',
    name: 'VITA VIP-48L Insulated Shipper (72h Class)',
    qualificationDurationHours: 72,
    validatedAmbientMinC: 15,
    validatedAmbientMaxC: 35,
    validatedAmbientProfile: '+15°C to +35°C Maharashtra Summer Corridor',
    payloadCapacityDoses: 1200,
    conditioningTimestamp: '2026-12-12T04:15:00Z',
    coolantSpec: '6x Conditioned PCM +5°C / Gel Packs (24h pre-conditioned)',
    notes:
      'Qualification duration is an operational pack-out envelope under the stated ambient profile — NOT a WHO PQS guaranteed +2°C to +8°C protection claim.',
  },
  {
    id: 'PKO-VIP-96',
    name: 'VITA Long-Haul VIP-80L Shipper (96h Class)',
    qualificationDurationHours: 96,
    validatedAmbientMinC: 15,
    validatedAmbientMaxC: 40,
    validatedAmbientProfile: '+15°C to +40°C Vidarbha Peak Heat Profile',
    payloadCapacityDoses: 2400,
    conditioningTimestamp: '2026-12-12T03:00:00Z',
    coolantSpec: '8x High-Enthalpy Phase-Change Bricks (+4.0°C)',
    notes:
      'Higher thermal mass buffer for long-haul Nagpur–Vidarbha corridors; window never extends past 96h regardless of probe reading.',
  },
  {
    id: 'PKO-STD-LEGACY',
    name: 'Legacy EPS Foam Box (Unqualified Baseline)',
    qualificationDurationHours: 24,
    validatedAmbientMinC: 15,
    validatedAmbientMaxC: 28,
    validatedAmbientProfile: '+15°C to +28°C (Unvalidated above +28°C)',
    payloadCapacityDoses: 1200,
    conditioningTimestamp: '2026-12-12T07:00:00Z',
    coolantSpec: 'Standard ice-gel packs without phase-stabilised barrier',
    notes:
      'Legacy model relies on active truck refrigeration; outside validated ambient profile above +28°C.',
  },
];

export const DEFAULT_RECEIVING_READINESS_CONFIG: ReceivingReadinessConfig = {
  appointmentConfirmHoursBefore: 24,
  etaNotificationHoursBefore: 2,
  driverDispatcherEscalationMin: 30,
  customerAdminEscalationMin: 60,
  contingencyPlanningConsumedPct: 60,
  contingencyActivationConsumedPct: 80,
  approachingTempLimitC: 7.0,
  isProposedThresholdDisclaimer:
    'Proposed VITA operating thresholds for pilot testing — NOT statutory or regulatory requirements.',
};

export interface PackoutEvaluation {
  remainingHours: number;
  consumedPct: number;
  outsideValidatedAmbient: boolean;
  windowExpired: boolean;
  contingencyPlanningTriggered: boolean;
  contingencyActivationTriggered: boolean;
  statusNote: string;
}

/**
 * Evaluates pack-out protection state.
 * STRICT INTEGRITY RULE: Never extends qualified protection window merely because simulated temperature remains acceptable.
 */
export function evaluatePackoutProtection(
  profile: PackoutProfile,
  consumedHours: number,
  ambientTempC: number,
  payloadTempC: number,
  rules: ReceivingReadinessConfig = DEFAULT_RECEIVING_READINESS_CONFIG
): PackoutEvaluation {
  const clampedConsumed = Math.max(0, consumedHours);
  // Window is strictly capped at qualificationDurationHours — never extended
  const remainingHours = Number(Math.max(0, profile.qualificationDurationHours - clampedConsumed).toFixed(2));
  const consumedPct = Number(
    Math.min(100, (clampedConsumed / Math.max(1, profile.qualificationDurationHours)) * 100).toFixed(1)
  );
  const windowExpired = remainingHours <= 0;
  const outsideValidatedAmbient =
    ambientTempC > profile.validatedAmbientMaxC || ambientTempC < profile.validatedAmbientMinC;

  const contingencyPlanningTriggered = consumedPct >= rules.contingencyPlanningConsumedPct;
  const contingencyActivationTriggered =
    consumedPct >= rules.contingencyActivationConsumedPct || payloadTempC >= rules.approachingTempLimitC;

  let statusNote = `${remainingHours.toFixed(1)}h of ${profile.qualificationDurationHours}h qualified window remaining.`;
  if (windowExpired) {
    statusNote =
      'QUALIFIED WINDOW EXPIRED: Cannot extend window even if simulated temperature remains in +2°C to +8°C.';
  } else if (outsideValidatedAmbient) {
    statusNote = `OUTSIDE VALIDATED AMBIENT PROFILE (${ambientTempC.toFixed(1)}°C vs ${profile.validatedAmbientProfile}).`;
  }

  return {
    remainingHours,
    consumedPct,
    outsideValidatedAmbient,
    windowExpired,
    contingencyPlanningTriggered,
    contingencyActivationTriggered,
    statusNote,
  };
}
