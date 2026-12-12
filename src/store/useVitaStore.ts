import { create } from 'zustand';
import { DEMO_SCENES, type TwinCameraPreset } from '../config/demoScenes';
import {
  DEMO_SHIPMENT_ID,
  INITIAL_BATCHES,
  INITIAL_DUAL_SCENARIO,
  INITIAL_PARTNERS,
  INITIAL_RECEIVING_BAY,
  INITIAL_SHIPMENTS,
} from '../config/scenarios';
import type {
  AppModuleId,
  AuditEvent,
  BatchRecord,
  DemoMode,
  DualScenarioBranch,
  IncidentRecord,
  ManufacturerStabilityInput,
  PartnerScorecard,
  QADisposition,
  ReceivingBayState,
  ReceivingReadinessConfig,
  ShipmentRecord,
  ZoneId,
} from '../config/types';
import { audioEngine } from '../engines/audioEngine';
import {
  calculateInvestmentModel,
  DEFAULT_INVESTMENT_INPUTS,
  type InvestmentInputs,
  type InvestmentOutputs,
} from '../engines/financialEngine';
import { DEFAULT_RECEIVING_READINESS_CONFIG } from '../engines/payloadProtection';
import {
  canAllocateBatch,
  canExecuteQADisposition,
  evaluatePartnerQualification,
} from '../engines/qualityRules';
import {
  createAuditEntry,
  formatSimClock,
  stepSimulationState,
} from '../engines/simulationEngine';

export type ActorRole = 'OPS_DISPATCH' | 'COMMERCIAL_LEAD' | 'QA_LEAD';

interface VitaState {
  // Navigation & UI
  activeModule: AppModuleId;
  selectedShipmentId: string;
  selectedZoneId: ZoneId | null;
  activeActorRole: ActorRole;
  statusBanner: { kind: 'info' | 'warn' | 'error' | 'success'; message: string } | null;

  // Simulation Core
  isRunning: boolean;
  isPaused: boolean;
  simSpeed: 1 | 2 | 4;
  simTimeSec: number;
  seedStep: number;
  shipments: ShipmentRecord[];
  incidents: IncidentRecord[];
  batches: BatchRecord[];
  partners: PartnerScorecard[];
  auditEvents: AuditEvent[];

  // Dual-Scenario & Receiving Readiness
  dualScenario: {
    legacy: DualScenarioBranch;
    vita: DualScenarioBranch;
  };
  receivingBay: ReceivingBayState;
  receivingRules: ReceivingReadinessConfig;

  // Scenario Controls
  faultInjected: boolean;
  customerDelayInjected: boolean;
  operatorContacted: boolean;
  contingencyActivated: boolean;
  transferChecklist: [boolean, boolean, boolean, boolean];
  monitoringOnlySelected: boolean;

  // Digital Twin Camera
  twinCameraPreset: TwinCameraPreset;
  twinCutawayEnabled: boolean;

  // Guided Demo Controller
  demoMode: DemoMode;
  demoSceneIndex: number;
  demoSceneElapsedSec: number;
  autoPlayDemo: boolean;
  decisionPauseActive: boolean;
  isFullscreen: boolean;

  // Audio Controls
  audioUnlocked: boolean;
  muted: boolean;
  volume: number;
  sfxEnabled: boolean;
  narrationEnabled: boolean;
  activeCaption: string;

  // Investment Model
  investmentInputs: InvestmentInputs;
  investmentOutputs: InvestmentOutputs;

  // Actions
  setActiveModule: (module: AppModuleId) => void;
  setSelectedShipmentId: (id: string) => void;
  setSelectedZoneId: (id: ZoneId | null) => void;
  setActiveActorRole: (role: ActorRole) => void;
  clearStatusBanner: () => void;

  tick: (dtRealSeconds: number) => void;
  togglePause: () => void;
  setPaused: (paused: boolean) => void;
  setSimSpeed: (speed: 1 | 2 | 4) => void;
  restartSimulation: (preserveDemoMode?: boolean) => void;

  // Operational & Incident Actions
  injectRefrigerationFault: () => void;
  injectCustomerDelay: () => void;
  triggerHospitalReceivingWait: () => void;
  resolveHospitalReceivingPersonnel: () => void;
  updateReceivingRules: (partial: Partial<ReceivingReadinessConfig>) => void;
  selectShipmentPackout: (shipmentId: string, packoutId: string) => void;
  assignPartnerToShipment: (shipmentId: string, partnerId: string) => { ok: boolean; message: string };
  toggleCargoDoor: (shipmentId?: string) => void;
  acknowledgeIncident: (incidentId: string) => void;
  collectIncidentEvidence: (incidentId: string) => void;
  setManufacturerStabilityInput: (incidentId: string, stabilityInput: ManufacturerStabilityInput) => void;
  contactVehicleOperator: () => void;
  selectContinueMonitoring: () => void;
  activateContingencyTransfer: () => void;
  toggleTransferChecklistStep: (index: 0 | 1 | 2 | 3) => void;
  notifyQaAndPlaceHold: () => void;
  executeQaDisposition: (
    incidentId: string,
    disposition: QADisposition,
    stabilityNotes: string
  ) => { ok: boolean; message: string };

  // Inventory & Partner Actions
  allocateBatchDoses: (batchId: string, doses: number) => { ok: boolean; message: string };
  updatePartnerCriterion: (
    partnerId: string,
    criterion: keyof PartnerScorecard['criteria'],
    value: number
  ) => void;
  setPartnerCriticalFailure: (partnerId: string, failure: string | null) => void;

  // Digital Twin Actions
  setTwinCameraPreset: (preset: TwinCameraPreset) => void;
  setTwinCutawayEnabled: (enabled: boolean) => void;

  // Investment Actions
  updateInvestmentInputs: (partial: Partial<InvestmentInputs>) => void;
  resetInvestmentInputs: () => void;

  // Demo & Audio Actions
  unlockAudio: () => void;
  toggleMute: () => void;
  setVolume: (vol: number) => void;
  toggleSfx: () => void;
  toggleNarration: () => void;
  startDemo: (mode: Exclude<DemoMode, 'none'>) => void;
  exitDemo: () => void;
  goToScene: (sceneNum: number) => void;
  nextScene: () => void;
  prevScene: () => void;
  setAutoPlayDemo: (enabled: boolean) => void;
  setIsFullscreen: (fs: boolean) => void;
}

function buildInitialAuditEvents(): AuditEvent[] {
  return [
    {
      id: 'EVT-0001',
      timestampIso: '2026-12-12T08:30:00.000Z',
      simTimeSec: 0,
      shipmentId: DEMO_SHIPMENT_ID,
      eventType: 'DISPATCH',
      previousState: 'STAGED_PUNE_CDC',
      newState: 'IN_TRANSIT',
      responsibleActor: 'Dispatch-Ops-Pune',
      evidence:
        '1,200 doses Batch VAC-MH-2026-084B inside VIP-48L shipper (72h class) hauled by qualified partner PTR-SAHYADRI; independent VITA logger active at +4.6°C.',
      requiredNextAction: 'Monitor compartment & payload probes along Pune–Nagpur corridor.',
      provenance: 'SIMULATED',
    },
  ];
}

function cloneInitialShipments(): ShipmentRecord[] {
  return INITIAL_SHIPMENTS.map((s) => ({
    ...s,
    telemetryHistory: s.telemetryHistory.map((t) => ({ ...t })),
  }));
}

function cloneInitialDualScenario() {
  return {
    legacy: {
      ...INITIAL_DUAL_SCENARIO.legacy,
      escalationsTriggered: [...INITIAL_DUAL_SCENARIO.legacy.escalationsTriggered],
      history: INITIAL_DUAL_SCENARIO.legacy.history.map((h) => ({ ...h })),
    },
    vita: {
      ...INITIAL_DUAL_SCENARIO.vita,
      escalationsTriggered: [...INITIAL_DUAL_SCENARIO.vita.escalationsTriggered],
      history: INITIAL_DUAL_SCENARIO.vita.history.map((h) => ({ ...h })),
    },
  };
}

function cloneInitialReceivingBay(): ReceivingBayState {
  return {
    ...INITIAL_RECEIVING_BAY,
    notificationsLog: [...INITIAL_RECEIVING_BAY.notificationsLog],
  };
}

function cloneInitialBatches(): BatchRecord[] {
  return INITIAL_BATCHES.map((b) => ({
    ...b,
    movementHistory: b.movementHistory.map((m) => ({ ...m })),
  }));
}

function cloneInitialPartners(): PartnerScorecard[] {
  return INITIAL_PARTNERS.map((p) => ({
    ...p,
    criteria: { ...p.criteria },
  }));
}

export const useVitaStore = create<VitaState>((set, get) => ({
  activeModule: 'network',
  selectedShipmentId: DEMO_SHIPMENT_ID,
  selectedZoneId: null,
  activeActorRole: 'OPS_DISPATCH',
  statusBanner: null,

  isRunning: true,
  isPaused: false,
  simSpeed: 1,
  simTimeSec: 0,
  seedStep: 0,
  shipments: cloneInitialShipments(),
  incidents: [],
  batches: cloneInitialBatches(),
  partners: cloneInitialPartners(),
  auditEvents: buildInitialAuditEvents(),
  dualScenario: cloneInitialDualScenario(),
  receivingBay: cloneInitialReceivingBay(),
  receivingRules: { ...DEFAULT_RECEIVING_READINESS_CONFIG },

  faultInjected: false,
  customerDelayInjected: false,
  operatorContacted: false,
  contingencyActivated: false,
  transferChecklist: [false, false, false, false],
  monitoringOnlySelected: false,

  twinCameraPreset: 'exterior',
  twinCutawayEnabled: true,

  demoMode: 'none',
  demoSceneIndex: 1,
  demoSceneElapsedSec: 0,
  autoPlayDemo: true,
  decisionPauseActive: false,
  isFullscreen: false,

  audioUnlocked: false,
  muted: false,
  volume: 0.55,
  sfxEnabled: true,
  narrationEnabled: true,
  activeCaption: '',

  investmentInputs: { ...DEFAULT_INVESTMENT_INPUTS },
  investmentOutputs: calculateInvestmentModel(DEFAULT_INVESTMENT_INPUTS),

  setActiveModule: (module) => set({ activeModule: module }),
  setSelectedShipmentId: (id) => set({ selectedShipmentId: id }),
  setSelectedZoneId: (id) => set({ selectedZoneId: id }),
  setActiveActorRole: (role) => set({ activeActorRole: role }),
  clearStatusBanner: () => set({ statusBanner: null }),

  tick: (dtRealSeconds) => {
    const state = get();
    if (!state.isRunning || state.isPaused) return;

    const dtSim = dtRealSeconds * state.simSpeed * (state.demoMode === 'instant' ? 2.4 : 1);

    const nextSceneIdx = state.demoSceneIndex;
    const nextSceneElapsed = state.demoSceneElapsedSec + dtRealSeconds;
    let nextDecisionPause = state.decisionPauseActive;
    let shouldPauseAtDecision = false;

    if (state.demoMode === 'guided' || state.demoMode === 'instant') {
      const currentSpec = DEMO_SCENES[state.demoSceneIndex - 1];
      const sceneDuration =
        state.demoMode === 'instant'
          ? currentSpec.instantDurationSec
          : currentSpec.guidedDurationSec;

      if (state.demoSceneIndex === 2 && !state.faultInjected && nextSceneElapsed >= 3.0) {
        get().injectRefrigerationFault();
      }
      if (state.demoSceneIndex === 3 && !state.receivingBay.arrivedAtBay && nextSceneElapsed >= 1.2) {
        get().triggerHospitalReceivingWait();
      }

      if (
        state.demoSceneIndex === 4 &&
        state.demoMode === 'guided' &&
        !state.contingencyActivated &&
        !state.decisionPauseActive &&
        nextSceneElapsed >= 2.0
      ) {
        shouldPauseAtDecision = true;
        nextDecisionPause = true;
      }

      if (state.demoMode === 'instant' && state.demoSceneIndex === 4) {
        if (!state.contingencyActivated && nextSceneElapsed >= 1.5) {
          get().activateContingencyTransfer();
        }
        const inc = get().incidents[0];
        if (inc && !inc.evidenceCollected && nextSceneElapsed >= 3.0) {
          get().collectIncidentEvidence(inc.id);
          get().setManufacturerStabilityInput(inc.id, 'STABLE_WITHIN_BUDGET');
        }
        if (inc && inc.finalDisposition === 'PENDING' && nextSceneElapsed >= 5.5) {
          set({ activeActorRole: 'QA_LEAD' });
          get().executeQaDisposition(
            inc.id,
            'RELEASE_CONDITIONAL',
            'Instant sprint auto-review: VIP shipper buffered payload; manufacturer stability budget confirmed.'
          );
        }
      }

      if (state.autoPlayDemo && !shouldPauseAtDecision && nextSceneElapsed >= sceneDuration) {
        if (state.demoSceneIndex < 7) {
          get().goToScene(state.demoSceneIndex + 1);
          return;
        } else {
          set({ isPaused: true, demoSceneElapsedSec: sceneDuration });
          audioEngine.setPaused(true);
          return;
        }
      }
    }

    const latest = get();
    const simResult = stepSimulationState(
      {
        simTimeSec: latest.simTimeSec,
        seedStep: latest.seedStep,
        shipments: latest.shipments,
        incidents: latest.incidents,
        batches: latest.batches,
        auditEvents: latest.auditEvents,
        dualScenario: latest.dualScenario,
        receivingBay: latest.receivingBay,
        receivingRules: latest.receivingRules,
        faultInjected: latest.faultInjected,
        customerDelayInjected: latest.customerDelayInjected,
        contingencyActivated: latest.contingencyActivated,
        transferChecklistCompleted: latest.transferChecklist,
      },
      dtSim
    );

    for (const evt of simResult.triggeredAudioEvents) {
      if (evt === 'WARNING_THRESHOLD') audioEngine.playSfx('WARNING_TONE');
      if (evt === 'EXCURSION_ALARM') audioEngine.playSfx('EXCURSION_ALARM');
      if (evt === 'INCIDENT_ASSIGNED') audioEngine.playSfx('INCIDENT_ASSIGNED');
      if (evt === 'ESCALATION_OVERDUE') audioEngine.playSfx('ESCALATION_TONE');
      if (evt === 'COOLING_RESTORED') {
        audioEngine.updateRefrigerationAcousticState('RESTORED');
        audioEngine.playSfx('QA_RESOLUTION_CHIME');
      }
    }

    const primary = simResult.shipments.find((s) => s.id === DEMO_SHIPMENT_ID);
    if (primary) {
      if (primary.refrigerationStatus === 'FAULT' || primary.refrigerationStatus === 'DEGRADED') {
        audioEngine.updateRefrigerationAcousticState('FAULT');
      } else if (primary.refrigerationStatus === 'RESTORED') {
        audioEngine.updateRefrigerationAcousticState('RESTORED');
      } else {
        audioEngine.updateRefrigerationAcousticState('NORMAL');
      }
    }

    set({
      simTimeSec: simResult.simTimeSec,
      seedStep: simResult.seedStep,
      shipments: simResult.shipments,
      incidents: simResult.incidents,
      batches: simResult.batches,
      auditEvents: simResult.auditEvents,
      dualScenario: simResult.dualScenario,
      receivingBay: simResult.receivingBay,
      demoSceneIndex: nextSceneIdx,
      demoSceneElapsedSec: nextSceneElapsed,
      decisionPauseActive: nextDecisionPause,
      isPaused: shouldPauseAtDecision ? true : latest.isPaused,
    });

    if (shouldPauseAtDecision) {
      audioEngine.setPaused(true);
    }
  },

  togglePause: () => {
    const next = !get().isPaused;
    set({ isPaused: next });
    audioEngine.setPaused(next);
  },

  setPaused: (paused) => {
    set({ isPaused: paused });
    audioEngine.setPaused(paused);
  },

  setSimSpeed: (speed) => set({ simSpeed: speed }),

  restartSimulation: (preserveDemoMode = true) => {
    const currentDemoMode = preserveDemoMode ? get().demoMode : 'none';
    audioEngine.stopNarration();
    audioEngine.updateRefrigerationAcousticState('NORMAL');
    audioEngine.setPaused(false);

    const scene1 = DEMO_SCENES[0];
    set({
      isRunning: true,
      isPaused: false,
      simTimeSec: 0,
      seedStep: 0,
      shipments: cloneInitialShipments(),
      incidents: [],
      batches: cloneInitialBatches(),
      auditEvents: buildInitialAuditEvents(),
      dualScenario: cloneInitialDualScenario(),
      receivingBay: cloneInitialReceivingBay(),
      faultInjected: false,
      customerDelayInjected: false,
      operatorContacted: false,
      contingencyActivated: false,
      transferChecklist: [false, false, false, false],
      monitoringOnlySelected: false,
      decisionPauseActive: false,
      demoMode: currentDemoMode,
      demoSceneIndex: 1,
      demoSceneElapsedSec: 0,
      twinCameraPreset: currentDemoMode !== 'none' ? scene1.cameraPreset : 'exterior',
      activeCaption: currentDemoMode === 'guided' ? scene1.narration : '',
      statusBanner: { kind: 'info', message: 'Deterministic simulation reset to T+00:00.' },
    });

    if (currentDemoMode === 'guided') {
      audioEngine.speakNarration(scene1.narration);
      audioEngine.playSfx('SCAN');
    }
  },

  injectRefrigerationFault: () => {
    const state = get();
    if (state.faultInjected) return;
    const nextShipments = state.shipments.map((s) =>
      s.id === DEMO_SHIPMENT_ID ? { ...s, refrigerationStatus: 'FAULT' as const } : s
    );
    const evt = createAuditEntry(
      state.auditEvents.length,
      state.simTimeSec,
      DEMO_SHIPMENT_ID,
      'FAULT_INJECTED',
      'NORMAL',
      'FAULT',
      'Simulated-Telemetry-Injector',
      'Compressor fault injected across BOTH Legacy & VITA branches under +34.5°C ambient load.',
      'Track independent Compartment vs. Payload Core thermal evolution.'
    );
    audioEngine.updateRefrigerationAcousticState('FAULT');
    set({
      faultInjected: true,
      shipments: nextShipments,
      auditEvents: [...state.auditEvents, evt],
      statusBanner: {
        kind: 'warn',
        message: 'Refrigeration compressor fault injected on VLL-DEMO-042. Compartment & payload evolving independently.',
      },
    });
  },

  injectCustomerDelay: () => {
    get().triggerHospitalReceivingWait();
  },

  triggerHospitalReceivingWait: () => {
    const state = get();
    if (state.receivingBay.arrivedAtBay) return;
    const nextShipments = state.shipments.map((s) =>
      s.id === DEMO_SHIPMENT_ID
        ? {
            ...s,
            status: s.qaHoldActive ? s.status : ('WAITING_AT_BAY' as const),
            customerReceivingReady: false,
            customerDelayNote: 'Nagpur Hospital Dock — Receiving personnel unavailable',
          }
        : s
    );
    const evt = createAuditEntry(
      state.auditEvents.length,
      state.simTimeSec,
      DEMO_SHIPMENT_ID,
      'RECEIVING_WAIT',
      'IN_TRANSIT',
      'WAITING_AT_BAY',
      'Nagpur-Hospital-Dock',
      'Vehicle arrived at hospital receiving bay; authorised receiving personnel unavailable (24h appt & 2h ETA logs verified).',
      'Start 30m driver/dispatcher & 60m customer admin escalation timers.'
    );
    audioEngine.playSfx('WARNING_TONE');
    set({
      customerDelayInjected: true,
      shipments: nextShipments,
      receivingBay: {
        ...state.receivingBay,
        arrivedAtBay: true,
        personnelAvailable: false,
        notificationsLog: [
          ...state.receivingBay.notificationsLog,
          'Pre-check: 24h Appointment Confirmed · 2h ETA Notified.',
          'T+0m Bay Arrival: Receiving personnel unavailable. Wait timer started.',
        ],
      },
      auditEvents: [...state.auditEvents, evt],
      statusBanner: {
        kind: 'warn',
        message: 'Arrived at Hospital Receiving Bay: Personnel unavailable. Readiness escalation timers active.',
      },
    });
  },

  resolveHospitalReceivingPersonnel: () => {
    const state = get();
    if (!state.receivingBay.arrivedAtBay) return;
    audioEngine.playSfx('CONTINGENCY_CLICK');
    set({
      receivingBay: {
        ...state.receivingBay,
        personnelAvailable: true,
        notificationsLog: [
          ...state.receivingBay.notificationsLog,
          `+${state.receivingBay.waitMinutesElapsed.toFixed(0)}m: Hospital receiving staff signed handover.`,
        ],
      },
      shipments: state.shipments.map((s) =>
        s.id === DEMO_SHIPMENT_ID
          ? { ...s, customerReceivingReady: true, customerDelayNote: null, signedHandover: true }
          : s
      ),
    });
  },

  updateReceivingRules: (partial) =>
    set((state) => ({
      receivingRules: { ...state.receivingRules, ...partial },
    })),

  selectShipmentPackout: (shipmentId, packoutId) => {
    audioEngine.playSfx('SCAN');
    set((state) => ({
      shipments: state.shipments.map((s) => (s.id === shipmentId ? { ...s, packoutId } : s)),
    }));
  },

  assignPartnerToShipment: (shipmentId, partnerId) => {
    const state = get();
    const partner = state.partners.find((p) => p.id === partnerId);
    if (!partner) return { ok: false, message: 'Partner not found.' };

    const evalRes = evaluatePartnerQualification(partner);
    if (!evalRes.eligibleToHaul) {
      audioEngine.playSfx('WARNING_TONE');
      const evt = createAuditEntry(
        state.auditEvents.length,
        state.simTimeSec,
        shipmentId,
        'PARTNER_BLOCKED',
        'PARTNER_ASSIGNMENT_REQUEST',
        'BLOCKED_CRITICAL_FAILURE',
        'VITA-Partner-Governance',
        `Blocked assignment of ${partner.name}: ${evalRes.blockingReason}`,
        'Select a qualified partner; VITA retains payload logger & QA control.'
      );
      set({
        auditEvents: [...state.auditEvents, evt],
        statusBanner: { kind: 'error', message: evalRes.blockingReason ?? 'Partner ineligible to haul.' },
      });
      return { ok: false, message: evalRes.blockingReason ?? 'Partner blocked.' };
    }

    audioEngine.playSfx('CONTINGENCY_CLICK');
    set({
      shipments: state.shipments.map((s) => (s.id === shipmentId ? { ...s, partnerId } : s)),
      statusBanner: {
        kind: 'success',
        message: `Assigned ${partner.name} (Rent the wheels) — VITA retains independent payload monitoring & QA disposition.`,
      },
    });
    return { ok: true, message: 'Qualified partner assigned.' };
  },

  toggleCargoDoor: (shipmentId = DEMO_SHIPMENT_ID) => {
    const state = get();
    const target = state.shipments.find((s) => s.id === shipmentId);
    if (!target) return;
    const nextDoor = (target.doorStatus === 'CLOSED' ? 'OPEN' : 'CLOSED') as 'OPEN' | 'CLOSED';
    audioEngine.playSfx(nextDoor === 'OPEN' ? 'DOOR_OPEN' : 'DOOR_CLOSE');

    const nextShipments = state.shipments.map((s) =>
      s.id === shipmentId ? { ...s, doorStatus: nextDoor } : s
    );
    const evt = createAuditEntry(
      state.auditEvents.length,
      state.simTimeSec,
      shipmentId,
      'DOOR_EVENT',
      target.doorStatus,
      nextDoor,
      state.activeActorRole,
      `Cargo rear doors transitioned to ${nextDoor} at +${target.ambientTempC.toFixed(1)}°C ambient.`,
      nextDoor === 'OPEN' ? 'Minimize open-door dwell time to prevent rapid heat ingress.' : 'Verify door seal gasket lock.'
    );
    set({
      shipments: nextShipments,
      auditEvents: [...state.auditEvents, evt],
    });
  },

  acknowledgeIncident: (incidentId) => {
    const state = get();
    const inc = state.incidents.find((i) => i.id === incidentId);
    if (!inc || inc.acknowledgedAtSimSec !== null) return;

    audioEngine.playSfx('CONTINGENCY_CLICK');
    const ackSec = state.simTimeSec;
    const nextIncidents = state.incidents.map((i) =>
      i.id === incidentId
        ? {
            ...i,
            acknowledgedAtSimSec: ackSec,
            status: 'ACKNOWLEDGED' as const,
            escalationHistory: [
              ...i.escalationHistory,
              `T+${formatSimClock(ackSec)}: Alarm acknowledged by ${state.activeActorRole} (${Math.round(ackSec - i.createdAtSimSec)}s post-breach).`,
            ],
          }
        : i
    );
    const evt = createAuditEntry(
      state.auditEvents.length,
      state.simTimeSec,
      inc.shipmentId,
      'OPERATOR_ACTION',
      'OPEN_UNACKNOWLEDGED',
      'ACKNOWLEDGED',
      state.activeActorRole,
      `Incident ${incidentId} acknowledged in ${Math.round(ackSec - inc.createdAtSimSec)}s (Target ≤15 min).`,
      'Collect telemetry evidence and request manufacturer stability input.'
    );
    set({
      incidents: nextIncidents,
      auditEvents: [...state.auditEvents, evt],
    });
  },

  collectIncidentEvidence: (incidentId) => {
    const state = get();
    const inc = state.incidents.find((i) => i.id === incidentId);
    if (!inc || inc.evidenceCollected) return;
    audioEngine.playSfx('SCAN');
    const nextIncidents = state.incidents.map((i) =>
      i.id === incidentId
        ? {
            ...i,
            evidenceCollected: true,
            status: 'EVIDENCE_COLLECTED' as const,
            escalationHistory: [
              ...i.escalationHistory,
              `T+${formatSimClock(state.simTimeSec)}: Independent payload & compartment logger CSV/SHA-256 evidence bundle collected.`,
            ],
          }
        : i
    );
    const evt = createAuditEntry(
      state.auditEvents.length,
      state.simTimeSec,
      inc.shipmentId,
      'EVIDENCE_COLLECTED',
      inc.status,
      'EVIDENCE_COLLECTED',
      state.activeActorRole,
      `Collected logger trace: Peak Comp +${inc.peakTempC.toFixed(1)}°C / Peak Payload +${inc.peakPayloadTempC.toFixed(1)}°C.`,
      'Obtain manufacturer stability budget input before QA disposition.'
    );
    set({
      incidents: nextIncidents,
      auditEvents: [...state.auditEvents, evt],
    });
  },

  setManufacturerStabilityInput: (incidentId, stabilityInput) => {
    const state = get();
    const inc = state.incidents.find((i) => i.id === incidentId);
    if (!inc) return;
    audioEngine.playSfx('CONTINGENCY_CLICK');
    const nextIncidents = state.incidents.map((i) =>
      i.id === incidentId
        ? {
            ...i,
            evidenceCollected: true,
            manufacturerStabilityInput: stabilityInput,
            status: 'STABILITY_REVIEW' as const,
            escalationHistory: [
              ...i.escalationHistory,
              `T+${formatSimClock(state.simTimeSec)}: Manufacturer stability input recorded = ${stabilityInput}.`,
            ],
          }
        : i
    );
    const evt = createAuditEntry(
      state.auditEvents.length,
      state.simTimeSec,
      inc.shipmentId,
      'STABILITY_INPUT',
      inc.status,
      'STABILITY_REVIEW',
      'Manufacturer-QA-Desk',
      `Manufacturer stability assessment: ${stabilityInput} for Batch ${inc.batchId}.`,
      'QA_LEAD to execute final disposition (Release / Continued Hold / Reject).'
    );
    set({
      incidents: nextIncidents,
      auditEvents: [...state.auditEvents, evt],
    });
  },

  contactVehicleOperator: () => {
    const state = get();
    audioEngine.playSfx('CONTINGENCY_CLICK');
    const evt = createAuditEntry(
      state.auditEvents.length,
      state.simTimeSec,
      DEMO_SHIPMENT_ID,
      'OPERATOR_ACTION',
      'UNCONTACTED',
      'DRIVER_BRIEFED',
      state.activeActorRole,
      '3PL partner driver confirmed compressor fault; instructed to keep insulated shipper sealed.',
      'Dispatch contingency relay or place QA hold.'
    );
    set({
      operatorContacted: true,
      auditEvents: [...state.auditEvents, evt],
      statusBanner: { kind: 'info', message: '3PL driver contacted: cargo & shipper seals verified intact.' },
    });
  },

  selectContinueMonitoring: () => {
    const state = get();
    audioEngine.playSfx('WARNING_TONE');
    const evt = createAuditEntry(
      state.auditEvents.length,
      state.simTimeSec,
      DEMO_SHIPMENT_ID,
      'OPERATOR_ACTION',
      'DECISION_GATE',
      'MONITOR_ONLY',
      state.activeActorRole,
      'Operator chose passive monitoring; thermal rise continues until active cooling or contingency is triggered.',
      'Escalate before qualified pack-out window expires.'
    );
    set({
      monitoringOnlySelected: true,
      isPaused: false,
      decisionPauseActive: false,
      auditEvents: [...state.auditEvents, evt],
      statusBanner: {
        kind: 'warn',
        message: 'Monitoring without intervention: compartment & payload temperatures continue drifting.',
      },
    });
    audioEngine.setPaused(false);
  },

  activateContingencyTransfer: () => {
    const state = get();
    audioEngine.playSfx('CONTINGENCY_CLICK');
    audioEngine.playSfx('COMPRESSOR_RESTART');
    audioEngine.updateRefrigerationAcousticState('RESTORED');

    const nextShipments = state.shipments.map((s) =>
      s.id === DEMO_SHIPMENT_ID
        ? {
            ...s,
            contingencyDestinationId: 'jalna_contingency',
            routeLabel: 'Pune → Jalna–Washim Qualified Relay (Rerouted)',
            etaMinutes: 42,
            status: 'CONTINGENCY_REROUTED' as const,
            refrigerationStatus: 'CONTINGENCY_ACTIVE' as const,
            qaHoldActive: true,
          }
        : s
    );

    const nextIncidents = state.incidents.map((inc) =>
      inc.shipmentId === DEMO_SHIPMENT_ID
        ? {
            ...inc,
            acknowledgedAtSimSec: inc.acknowledgedAtSimSec ?? state.simTimeSec,
            status: 'QA_PENDING' as const,
            correctiveActions: [
              ...inc.correctiveActions,
              `T+${formatSimClock(state.simTimeSec)}: Rerouted to Jalna–Washim Qualified Relay; backup reefer unit activated.`,
            ],
          }
        : inc
    );

    const evt = createAuditEntry(
      state.auditEvents.length,
      state.simTimeSec,
      DEMO_SHIPMENT_ID,
      'CONTINGENCY_ACTIVATED',
      'QA_HOLD_REQUIRED',
      'CONTINGENCY_REROUTED',
      state.activeActorRole,
      'Backup reefer unit #CR-19 confirmed at Jalna–Washim Relay (+4.2°C pre-cooled). Updated ETA: 42 min.',
      'Complete 4-point validated-transfer checklist, collect evidence & manufacturer stability input.'
    );

    set({
      contingencyActivated: true,
      decisionPauseActive: false,
      isPaused: false,
      transferChecklist: [true, true, false, false],
      receivingBay: {
        ...state.receivingBay,
        contingencyActivated: true,
        notificationsLog: [
          ...state.receivingBay.notificationsLog,
          'Contingency Activated: Payload transferred to qualified backup bay #CR-19.',
        ],
      },
      shipments: nextShipments,
      incidents: nextIncidents,
      auditEvents: [...state.auditEvents, evt],
      statusBanner: {
        kind: 'success',
        message: 'Contingency transfer activated: VLL-DEMO-042 rerouted to Jalna–Washim Relay. QA Hold remains active.',
      },
    });
    audioEngine.setPaused(false);
  },

  toggleTransferChecklistStep: (index) => {
    const state = get();
    const copy: [boolean, boolean, boolean, boolean] = [...state.transferChecklist];
    copy[index] = !copy[index];
    audioEngine.playSfx('SCAN');
    set({ transferChecklist: copy });
  },

  notifyQaAndPlaceHold: () => {
    const state = get();
    audioEngine.playSfx('INCIDENT_ASSIGNED');
    const nextShipments = state.shipments.map((s) =>
      s.id === DEMO_SHIPMENT_ID
        ? { ...s, qaHoldActive: true, status: 'QA_REVIEW_PENDING' as const }
        : s
    );
    const nextIncidents = state.incidents.map((inc) =>
      inc.shipmentId === DEMO_SHIPMENT_ID
        ? {
            ...inc,
            acknowledgedAtSimSec: inc.acknowledgedAtSimSec ?? state.simTimeSec,
            status: 'QA_PENDING' as const,
            correctiveActions: [
              ...inc.correctiveActions,
              `T+${formatSimClock(state.simTimeSec)}: QA notified; mandatory hold lock placed on Batch ${inc.batchId}.`,
            ],
          }
        : inc
    );
    const evt = createAuditEntry(
      state.auditEvents.length,
      state.simTimeSec,
      DEMO_SHIPMENT_ID,
      'QA_HOLD_ENFORCED',
      'EXCURSION_ACTIVE',
      'QA_REVIEW_PENDING',
      state.activeActorRole,
      'Batch VAC-MH-2026-084B locked against delivery allocation pending evidence & QA Lead stability review.',
      'Switch to QA_LEAD role and evaluate stability data.'
    );
    set({
      shipments: nextShipments,
      incidents: nextIncidents,
      auditEvents: [...state.auditEvents, evt],
      statusBanner: {
        kind: 'info',
        message: 'QA notified and shipment placed on mandatory Quality Hold.',
      },
    });
  },

  executeQaDisposition: (incidentId, disposition, stabilityNotes) => {
    const state = get();
    const inc = state.incidents.find((i) => i.id === incidentId);
    if (!inc) return { ok: false, message: 'Incident not found.' };
    const ship = state.shipments.find((s) => s.id === inc.shipmentId);
    if (!ship) return { ok: false, message: 'Shipment not found.' };

    const check = canExecuteQADisposition(state.activeActorRole, ship, inc, disposition);
    if (!check.allowed) {
      audioEngine.playSfx('WARNING_TONE');
      set({ statusBanner: { kind: 'error', message: check.reason } });
      return { ok: false, message: check.reason };
    }

    audioEngine.playSfx('QA_RESOLUTION_CHIME');
    const isRelease = disposition === 'RELEASE_CONDITIONAL';
    const isContinuedHold = disposition === 'CONTINUED_HOLD';

    const nextShipments = state.shipments.map((s) =>
      s.id === ship.id
        ? {
            ...s,
            qaHoldActive: !isRelease,
            disposition,
            status: isRelease
              ? ('RELEASED_CONDITIONAL' as const)
              : isContinuedHold
              ? ('CONTINUED_HOLD' as const)
              : ('QUARANTINED_REJECTED' as const),
            deliveryConfirmedWithinHours: isRelease ? 1.4 : null,
          }
        : s
    );

    const nextIncidents = state.incidents.map((i) =>
      i.id === incidentId
        ? {
            ...i,
            closedAtSimSec: isContinuedHold ? null : state.simTimeSec,
            status: isRelease
              ? ('CLOSED_RELEASED' as const)
              : isContinuedHold
              ? ('CONTINUED_HOLD' as const)
              : ('CLOSED_REJECTED' as const),
            qaReviewer: 'Dr. M. Deshmukh (Simulated QA Lead)',
            qaStabilityNotes: stabilityNotes,
            finalDisposition: disposition,
            escalationHistory: [
              ...i.escalationHistory,
              `T+${formatSimClock(state.simTimeSec)}: QA Disposition = ${disposition} by QA_LEAD.`,
            ],
          }
        : i
    );

    const nextBatches = state.batches.map((b) =>
      b.batchId === ship.batchId
        ? {
            ...b,
            status: isRelease
              ? ('IN_TRANSIT' as const)
              : isContinuedHold
              ? ('QUARANTINED' as const)
              : ('REJECTED' as const),
            locationLabel: isRelease
              ? 'Released for Nagpur Delivery (QA Conditional)'
              : isContinuedHold
              ? 'Continued QA Hold — Additional Lab Stability Requested'
              : 'REJECTED — Quarantined at Relay Cage',
            movementHistory: [
              ...b.movementHistory,
              {
                date: '2026-12-12',
                location: 'VITA QA Disposition Gate',
                event: `${disposition}: ${stabilityNotes}`,
                actor: 'QA_LEAD',
              },
            ],
          }
        : b
    );

    const evt = createAuditEntry(
      state.auditEvents.length,
      state.simTimeSec,
      ship.id,
      'QA_DISPOSITION',
      'STABILITY_REVIEW',
      disposition,
      'QA_LEAD (Dr. M. Deshmukh)',
      `Comp Peak ${inc.peakTempC.toFixed(1)}°C / Payload Peak ${inc.peakPayloadTempC.toFixed(1)}°C; Stability: ${inc.manufacturerStabilityInput}. Notes: ${stabilityNotes}`,
      isRelease
        ? 'Complete delivery confirmation within 2h SLA.'
        : isContinuedHold
        ? 'Maintain hold until secondary manufacturer assay arrives.'
        : 'Initiate reverse-logistics destruction & replacement dispatch.'
    );

    set({
      shipments: nextShipments,
      incidents: nextIncidents,
      batches: nextBatches,
      auditEvents: [...state.auditEvents, evt],
      statusBanner: {
        kind: isRelease ? 'success' : isContinuedHold ? 'warn' : 'error',
        message: isRelease
          ? `QA Lead authorised Conditional Release for ${ship.id}.`
          : isContinuedHold
          ? `QA Lead placed ${ship.id} on Continued Hold pending additional stability data.`
          : `QA Lead rejected & quarantined Batch ${ship.batchId}. Delivery blocked.`,
      },
    });
    return { ok: true, message: `QA disposition recorded: ${disposition}` };
  },

  allocateBatchDoses: (batchId, doses) => {
    const state = get();
    const batch = state.batches.find((b) => b.batchId === batchId);
    if (!batch) return { ok: false, message: 'Batch not found.' };

    const check = canAllocateBatch(batch);
    if (!check.allowed) {
      audioEngine.playSfx('WARNING_TONE');
      set({ statusBanner: { kind: 'error', message: check.reason } });
      return { ok: false, message: check.reason };
    }

    const available = batch.dosesTotal - batch.dosesAllocated;
    const alloc = Math.min(doses, available);
    audioEngine.playSfx('SCAN');
    const nextBatches = state.batches.map((b) =>
      b.batchId === batchId
        ? {
            ...b,
            dosesAllocated: b.dosesAllocated + alloc,
            movementHistory: [
              ...b.movementHistory,
              {
                date: '2026-12-12',
                location: b.locationLabel,
                event: `Allocated ${alloc} doses via FEFO Rank #${b.fefoRank}`,
                actor: state.activeActorRole,
              },
            ],
          }
        : b
    );
    set({
      batches: nextBatches,
      statusBanner: { kind: 'success', message: `Allocated ${alloc} doses from ${batchId} (FEFO compliant).` },
    });
    return { ok: true, message: `Allocated ${alloc} doses.` };
  },

  updatePartnerCriterion: (partnerId, criterion, value) => {
    const clamped = Math.max(0, Math.min(100, value));
    set((state) => ({
      partners: state.partners.map((p) =>
        p.id === partnerId ? { ...p, criteria: { ...p.criteria, [criterion]: clamped } } : p
      ),
    }));
  },

  setPartnerCriticalFailure: (partnerId, failure) => {
    set((state) => ({
      partners: state.partners.map((p) =>
        p.id === partnerId ? { ...p, criticalQualityFailure: failure } : p
      ),
    }));
  },

  setTwinCameraPreset: (preset) => set({ twinCameraPreset: preset }),
  setTwinCutawayEnabled: (enabled) => set({ twinCutawayEnabled: enabled }),

  updateInvestmentInputs: (partial) => {
    const nextInputs = { ...get().investmentInputs, ...partial };
    set({
      investmentInputs: nextInputs,
      investmentOutputs: calculateInvestmentModel(nextInputs),
    });
  },

  resetInvestmentInputs: () => {
    set({
      investmentInputs: { ...DEFAULT_INVESTMENT_INPUTS },
      investmentOutputs: calculateInvestmentModel(DEFAULT_INVESTMENT_INPUTS),
    });
  },

  unlockAudio: () => {
    audioEngine.unlock();
    audioEngine.setAmbientActive(get().demoMode !== 'none');
    set({ audioUnlocked: true });
  },

  toggleMute: () => {
    const next = !get().muted;
    audioEngine.setMuted(next);
    set({ muted: next });
  },

  setVolume: (vol) => {
    audioEngine.setVolume(vol);
    set({ volume: vol });
  },

  toggleSfx: () => {
    const next = !get().sfxEnabled;
    audioEngine.setSfxEnabled(next);
    set({ sfxEnabled: next });
  },

  toggleNarration: () => {
    const next = !get().narrationEnabled;
    audioEngine.setNarrationEnabled(next);
    set({ narrationEnabled: next });
  },

  startDemo: (mode) => {
    audioEngine.unlock();
    audioEngine.setAmbientActive(true);
    set({
      audioUnlocked: true,
      demoMode: mode,
      autoPlayDemo: mode !== 'manual',
    });
    get().restartSimulation(true);
  },

  exitDemo: () => {
    audioEngine.stopNarration();
    audioEngine.setAmbientActive(false);
    set({
      demoMode: 'none',
      decisionPauseActive: false,
      activeCaption: '',
      isPaused: false,
    });
    audioEngine.setPaused(false);
  },

  goToScene: (sceneNum) => {
    const clamped = Math.max(1, Math.min(7, sceneNum));
    const spec = DEMO_SCENES[clamped - 1];
    const state = get();

    if (clamped >= 2 && !state.faultInjected) {
      get().injectRefrigerationFault();
    }
    if (clamped >= 3 && !state.receivingBay.arrivedAtBay) {
      get().triggerHospitalReceivingWait();
    }
    if (clamped >= 5 && !state.contingencyActivated && state.incidents.length > 0) {
      get().activateContingencyTransfer();
    }

    audioEngine.playSfx('CONTINGENCY_CLICK');
    if (state.demoMode === 'guided') {
      audioEngine.speakNarration(spec.narration);
    }

    set({
      demoSceneIndex: clamped,
      demoSceneElapsedSec: 0,
      decisionPauseActive: false,
      isPaused: false,
      twinCameraPreset: spec.cameraPreset,
      twinCutawayEnabled: spec.cameraPreset !== 'exterior',
      activeCaption: spec.narration,
    });
    audioEngine.setPaused(false);
  },

  nextScene: () => {
    const cur = get().demoSceneIndex;
    if (cur < 7) get().goToScene(cur + 1);
  },

  prevScene: () => {
    const cur = get().demoSceneIndex;
    if (cur > 1) get().goToScene(cur - 1);
  },

  setAutoPlayDemo: (enabled) => set({ autoPlayDemo: enabled }),
  setIsFullscreen: (fs) => set({ isFullscreen: fs }),
}));
