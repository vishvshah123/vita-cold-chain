export type DataProvenance =
  | 'CASE_DATA'
  | 'DERIVED'
  | 'SIMULATED'
  | 'ASSUMPTION'
  | 'TARGET';

export type ZoneId = 'pune_mumbai' | 'nashik_aurangabad' | 'nagpur_vidarbha';

export type StrategicOptionId = 'owned' | 'outsourced' | 'hybrid';

export type InfrastructurePosture =
  | 'RESERVE_PARTNER_CAPACITY'
  | 'CONTINUE_OUTSOURCING'
  | 'LEASE_INFRASTRUCTURE'
  | 'EVALUATE_OWNERSHIP';

export type FinancialScenarioMode = 'OFFICIAL' | 'SCENARIO_S' | 'CUSTOM_RESEARCH_JSON';

export type RefrigerationStatus =
  | 'NORMAL'
  | 'DEGRADED'
  | 'FAULT'
  | 'CONTINGENCY_ACTIVE'
  | 'RESTORED';

export type DoorStatus = 'CLOSED' | 'OPEN';

export type ShipmentStatus =
  | 'IN_TRANSIT'
  | 'WAITING_AT_BAY'
  | 'APPROACHING_THRESHOLD'
  | 'EXCURSION_ALERT'
  | 'QA_HOLD_REQUIRED'
  | 'CONTINGENCY_REROUTED'
  | 'QA_REVIEW_PENDING'
  | 'CONTINUED_HOLD'
  | 'RELEASED_CONDITIONAL'
  | 'QUARANTINED_REJECTED'
  | 'DELIVERED_COMPLIANT';

export type IncidentSeverity = 'WARNING' | 'CRITICAL';

export type IncidentStatus =
  | 'OPEN_UNACKNOWLEDGED'
  | 'ACKNOWLEDGED'
  | 'EVIDENCE_COLLECTED'
  | 'STABILITY_REVIEW'
  | 'CONTINGENCY_ACTIVE'
  | 'QA_PENDING'
  | 'CONTINUED_HOLD'
  | 'CLOSED_RELEASED'
  | 'CLOSED_REJECTED';

export type ManufacturerStabilityInput =
  | 'PENDING'
  | 'STABLE_WITHIN_BUDGET'
  | 'EXCEEDED_STABILITY_BUDGET'
  | 'NO_DATA';

export type QADisposition =
  | 'PENDING'
  | 'RELEASE_CONDITIONAL'
  | 'CONTINUED_HOLD'
  | 'QUARANTINE_REJECT';

export type DemoMode = 'none' | 'guided' | 'instant' | 'manual';

export type AppModuleId =
  | 'network'
  | 'shipments'
  | 'twin'
  | 'incidents'
  | 'inventory'
  | 'partners'
  | 'investment'
  | 'analytics'
  | 'reports';

export interface PackoutProfile {
  id: string;
  name: string;
  qualificationDurationHours: number;
  validatedAmbientMinC: number;
  validatedAmbientMaxC: number;
  validatedAmbientProfile: string;
  payloadCapacityDoses: number;
  conditioningTimestamp: string;
  coolantSpec: string;
  notes: string;
}

export interface ReceivingReadinessConfig {
  appointmentConfirmHoursBefore: number;
  etaNotificationHoursBefore: number;
  driverDispatcherEscalationMin: number;
  customerAdminEscalationMin: number;
  contingencyPlanningConsumedPct: number;
  contingencyActivationConsumedPct: number;
  approachingTempLimitC: number;
  isProposedThresholdDisclaimer: string;
}

export interface ReceivingBayState {
  arrivedAtBay: boolean;
  personnelAvailable: boolean;
  appointmentConfirmed24h: boolean;
  etaNotified2h: boolean;
  waitMinutesElapsed: number;
  driverDispatcherEscalated: boolean;
  customerAdminEscalated: boolean;
  contingencyPlanningTriggered: boolean;
  contingencyActivated: boolean;
  notificationsLog: string[];
}

export interface ZoneBaseline {
  id: ZoneId;
  name: string;
  corridorLabel: string;
  existingDosesLakh: number;
  additionalDosesLakh: number;
  shareOfAdditionalPct: number;
  existingServiceNote: string;
  hubStrategyNote: string;
  coordinates: { lat: number; lon: number };
}

export interface StrategicAlternative {
  id: StrategicOptionId;
  name: string;
  capexCrore: number;
  capexProvenance: DataProvenance;
  statedPremiumPct: number | null;
  summary: string;
  keyRisk: string;
  proposedRole: string;
}

export interface TelemetryPoint {
  simTimeSec: number;
  timestampLabel: string;
  cargoTempC: number; // Truck compartment temperature
  payloadTempC: number; // Independent shipper payload core temperature
  ambientTempC: number;
  setpointC: number;
  refrigerationStatus: RefrigerationStatus;
  doorStatus: DoorStatus;
}

export interface AuditEvent {
  id: string;
  timestampIso: string;
  simTimeSec: number;
  shipmentId: string;
  eventType:
    | 'DISPATCH'
    | 'TELEMETRY_CHECKPOINT'
    | 'FAULT_INJECTED'
    | 'RECEIVING_WAIT'
    | 'THRESHOLD_WARNING'
    | 'EXCURSION_BREACH'
    | 'OPERATOR_ACTION'
    | 'CONTINGENCY_ACTIVATED'
    | 'DOOR_EVENT'
    | 'REFRIGERATION_RESTORED'
    | 'QA_HOLD_ENFORCED'
    | 'EVIDENCE_COLLECTED'
    | 'STABILITY_INPUT'
    | 'QA_DISPOSITION'
    | 'PARTNER_BLOCKED'
    | 'DELIVERY_CONFIRMED';
  previousState: string;
  newState: string;
  responsibleActor: string;
  evidence: string;
  requiredNextAction: string;
  provenance: DataProvenance;
}

export interface IncidentRecord {
  id: string;
  shipmentId: string;
  batchId: string;
  createdAtSimSec: number;
  acknowledgedAtSimSec: number | null;
  closedAtSimSec: number | null;
  severity: IncidentSeverity;
  status: IncidentStatus;
  assignedOwner: string;
  peakTempC: number; // Compartment peak
  peakPayloadTempC: number; // Payload core peak
  excursionDurationSec: number;
  rootCause: string;
  evidenceCollected: boolean;
  manufacturerStabilityInput: ManufacturerStabilityInput;
  escalationHistory: string[];
  correctiveActions: string[];
  qaReviewer: string | null;
  qaStabilityNotes: string | null;
  capaId: string;
  capaSummary: string;
  finalDisposition: QADisposition;
}

export interface ShipmentRecord {
  id: string;
  routeLabel: string;
  originId: string;
  destinationId: string;
  contingencyDestinationId: string | null;
  zoneId: ZoneId;
  batchId: string;
  doses: number;
  requiredMinC: number;
  requiredMaxC: number;
  cargoTempC: number; // Truck compartment air temp
  payloadTempC: number; // Independent shipper payload temp
  ambientTempC: number;
  packoutId: string;
  packoutConsumedHours: number;
  loggerCalibrated: boolean;
  signedHandover: boolean;
  progressPct: number;
  etaMinutes: number;
  status: ShipmentStatus;
  refrigerationStatus: RefrigerationStatus;
  doorStatus: DoorStatus;
  loggerConnected: boolean;
  customerReceivingReady: boolean;
  customerDelayNote: string | null;
  partnerId: string;
  isDemoPrimary: boolean;
  qaHoldActive: boolean;
  disposition: QADisposition;
  deliveryConfirmedWithinHours: number | null;
  recordCompletenessPct: number;
  telemetryHistory: TelemetryPoint[];
}

export interface DualScenarioBranch {
  label: string;
  compartmentTempC: number;
  payloadTempC: number;
  ambientTempC: number;
  refrigerationStatus: RefrigerationStatus;
  packoutName: string;
  packoutConsumedHours: number;
  packoutQualifiedHours: number;
  independentLoggerActive: boolean;
  receivingWaitMinutes: number;
  escalationsTriggered: string[];
  contingencyActivated: boolean;
  excursionOccurred: boolean;
  peakPayloadTempC: number;
  qaHoldActive: boolean;
  disposition: QADisposition;
  history: Array<{ simTimeSec: number; compartmentTempC: number; payloadTempC: number }>;
}

export interface BatchRecord {
  batchId: string;
  vaccineName: string;
  manufacturer: string;
  dosesTotal: number;
  dosesAllocated: number;
  zoneId: ZoneId;
  locationLabel: string;
  expiryDate: string;
  daysToExpiry: number;
  fefoRank: number;
  status: 'AVAILABLE_FEFO' | 'NEAR_EXPIRY_PRIORITY' | 'IN_TRANSIT' | 'QUARANTINED' | 'REJECTED';
  tempRangeC: string;
  movementHistory: Array<{
    date: string;
    location: string;
    event: string;
    actor: string;
  }>;
}

export interface PartnerScorecard {
  id: string;
  name: string;
  region: string;
  fleetCount: number;
  isFictional: true;
  criteria: {
    temperatureMonitoring: number;
    calibration: number;
    vehicleQualification: number;
    documentation: number;
    staffCompetency: number;
    contingencyReadiness: number;
    historicalService: number;
    auditCompliance: number;
  };
  criticalQualityFailure: string | null;
  qualificationStatus: 'QUALIFIED' | 'CONDITIONAL' | 'BLOCKED_CRITICAL_FAILURE';
  onTimeRatePct: number;
  excursionRatePct: number;
}
