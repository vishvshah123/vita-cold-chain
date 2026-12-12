import React, { useEffect } from 'react';
import {
  CASE_FINANCIALS,
  CASE_OPERATIONS,
  CASE_STRATEGIC_ALTERNATIVES,
  CASE_ZONES,
} from '../../config/caseData';
import { DEMO_SCENES } from '../../config/demoScenes';
import { DEMO_SHIPMENT_ID } from '../../config/scenarios';
import { evaluatePackoutProtection, PACKOUT_LIBRARY } from '../../engines/payloadProtection';
import {
  evaluatePartnerQualification,
  evaluateQualityAssuredDelivery,
} from '../../engines/qualityRules';
import { formatSimClock } from '../../engines/simulationEngine';
import { useVitaStore } from '../../store/useVitaStore';
import { MaharashtraNetworkMap } from '../network/MaharashtraNetworkMap';
import { ProvenanceBadge } from '../shared/ProvenanceBadge';
import { TempTrendChart } from '../shared/TempTrendChart';
import { ColdChainTwin3D } from '../twin/ColdChainTwin3D';

const TRANSFER_STEPS = [
  '1. Pre-cooled backup unit #CR-19 (+4.2°C) verified',
  '2. Chain-of-custody electronic seal signed',
  '3. Batch VAC-MH-2026-084B telemetry logger paired',
  '4. Rear-door transfer completed (<4 min exposure)',
] as const;

export const GuidedSimulationOverlay: React.FC = () => {
  const demoMode = useVitaStore((s) => s.demoMode);
  const sceneIdx = useVitaStore((s) => s.demoSceneIndex);
  const sceneElapsed = useVitaStore((s) => s.demoSceneElapsedSec);
  const autoPlayDemo = useVitaStore((s) => s.autoPlayDemo);
  const isPaused = useVitaStore((s) => s.isPaused);
  const simTimeSec = useVitaStore((s) => s.simTimeSec);
  const simSpeed = useVitaStore((s) => s.simSpeed);
  const decisionPauseActive = useVitaStore((s) => s.decisionPauseActive);

  const muted = useVitaStore((s) => s.muted);
  const volume = useVitaStore((s) => s.volume);
  const sfxEnabled = useVitaStore((s) => s.sfxEnabled);
  const narrationEnabled = useVitaStore((s) => s.narrationEnabled);
  const activeCaption = useVitaStore((s) => s.activeCaption);
  const isFullscreen = useVitaStore((s) => s.isFullscreen);

  const shipments = useVitaStore((s) => s.shipments);
  const incidents = useVitaStore((s) => s.incidents);
  const partners = useVitaStore((s) => s.partners);
  const dualScenario = useVitaStore((s) => s.dualScenario);
  const receivingBay = useVitaStore((s) => s.receivingBay);
  const receivingRules = useVitaStore((s) => s.receivingRules);

  const selectedZoneId = useVitaStore((s) => s.selectedZoneId);
  const selectedShipmentId = useVitaStore((s) => s.selectedShipmentId);
  const activeActorRole = useVitaStore((s) => s.activeActorRole);
  const transferChecklist = useVitaStore((s) => s.transferChecklist);
  const contingencyActivated = useVitaStore((s) => s.contingencyActivated);
  const operatorContacted = useVitaStore((s) => s.operatorContacted);
  const monitoringOnlySelected = useVitaStore((s) => s.monitoringOnlySelected);

  const twinCameraPreset = useVitaStore((s) => s.twinCameraPreset);
  const twinCutawayEnabled = useVitaStore((s) => s.twinCutawayEnabled);

  const invInputs = useVitaStore((s) => s.investmentInputs);
  const invOutputs = useVitaStore((s) => s.investmentOutputs);

  const setActiveModule = useVitaStore((s) => s.setActiveModule);
  const setSelectedZoneId = useVitaStore((s) => s.setSelectedZoneId);
  const setSelectedShipmentId = useVitaStore((s) => s.setSelectedShipmentId);
  const setActiveActorRole = useVitaStore((s) => s.setActiveActorRole);
  const togglePause = useVitaStore((s) => s.togglePause);
  const setSimSpeed = useVitaStore((s) => s.setSimSpeed);
  const restartSimulation = useVitaStore((s) => s.restartSimulation);
  const toggleMute = useVitaStore((s) => s.toggleMute);
  const setVolume = useVitaStore((s) => s.setVolume);
  const toggleSfx = useVitaStore((s) => s.toggleSfx);
  const toggleNarration = useVitaStore((s) => s.toggleNarration);
  const setAutoPlayDemo = useVitaStore((s) => s.setAutoPlayDemo);
  const goToScene = useVitaStore((s) => s.goToScene);
  const nextScene = useVitaStore((s) => s.nextScene);
  const prevScene = useVitaStore((s) => s.prevScene);
  const exitDemo = useVitaStore((s) => s.exitDemo);
  const setIsFullscreen = useVitaStore((s) => s.setIsFullscreen);

  const selectContinueMonitoring = useVitaStore((s) => s.selectContinueMonitoring);
  const contactVehicleOperator = useVitaStore((s) => s.contactVehicleOperator);
  const activateContingencyTransfer = useVitaStore((s) => s.activateContingencyTransfer);
  const toggleTransferChecklistStep = useVitaStore((s) => s.toggleTransferChecklistStep);
  const notifyQaAndPlaceHold = useVitaStore((s) => s.notifyQaAndPlaceHold);
  const collectIncidentEvidence = useVitaStore((s) => s.collectIncidentEvidence);
  const setManufacturerStabilityInput = useVitaStore((s) => s.setManufacturerStabilityInput);
  const executeQaDisposition = useVitaStore((s) => s.executeQaDisposition);
  const updateInvestmentInputs = useVitaStore((s) => s.updateInvestmentInputs);
  const setTwinCameraPreset = useVitaStore((s) => s.setTwinCameraPreset);

  const primaryShip = shipments.find((s) => s.id === DEMO_SHIPMENT_ID) ?? shipments[0];
  const primaryInc = incidents[0] ?? null;
  const currentScene = DEMO_SCENES[sceneIdx - 1];
  const qadResult = evaluateQualityAssuredDelivery(primaryShip);
  const packout = PACKOUT_LIBRARY.find((p) => p.id === primaryShip.packoutId) ?? PACKOUT_LIBRARY[0];
  const packEval = evaluatePackoutProtection(
    packout,
    primaryShip.packoutConsumedHours,
    primaryShip.ambientTempC,
    primaryShip.payloadTempC,
    receivingRules
  );

  const sceneDuration =
    demoMode === 'instant' ? currentScene.instantDurationSec : currentScene.guidedDurationSec;
  const progressPct = Math.min(100, Math.round((sceneElapsed / Math.max(1, sceneDuration)) * 100));

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      // Ignore fullscreen denial
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const key = e.key.toLowerCase();
      if (key === ' ' || key === 'p') {
        e.preventDefault();
        togglePause();
      } else if (key === 'm') {
        e.preventDefault();
        toggleMute();
      } else if (key === 'r') {
        e.preventDefault();
        restartSimulation(true);
      } else if (key === 'f') {
        e.preventDefault();
        if (!document.fullscreenElement) {
          void document.documentElement.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
        } else {
          void document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
        }
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        nextScene();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        prevScene();
      } else if (['1', '2', '3', '4', '5', '6', '7'].includes(e.key)) {
        e.preventDefault();
        goToScene(Number(e.key));
      } else if (e.key === 'Escape') {
        if (!document.fullscreenElement) {
          exitDemo();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [exitDemo, goToScene, nextScene, prevScene, restartSimulation, setIsFullscreen, toggleMute, togglePause]);

  return (
    <div className="sim-dark fixed inset-0 z-50 flex flex-col bg-[#111317] text-slate-100 overflow-hidden select-none">
      {/* Compact Presentation Top Bar */}
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[#282D35] bg-[#16191D] px-5 py-2.5">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-5 w-5 items-center justify-center rounded-[4px] bg-[#0E5A6D] text-[11px] font-semibold text-white">
              V
            </span>
            <span className="text-[13.5px] font-semibold text-white">VITA Simulation</span>
            <span className="rounded-[4px] border border-[#2D333B] bg-[#1D2128] px-2 py-0.5 text-[11px] font-medium text-[#7DD3FC]">
              {demoMode === 'instant' ? '30s Sprint' : demoMode === 'manual' ? 'Manual' : 'Guided'}
            </span>
          </div>

          <div className="flex items-center gap-1 border-l border-[#282D35] pl-3">
            {DEMO_SCENES.map((sc) => {
              const active = sc.sceneNumber === sceneIdx;
              return (
                <button
                  key={sc.sceneNumber}
                  type="button"
                  onClick={() => goToScene(sc.sceneNumber)}
                  title={`${sc.sceneNumber}. ${sc.title}`}
                  className={`h-6 w-6 rounded-[4px] text-[11.5px] font-medium tabular-nums transition-colors ${
                    active
                      ? 'bg-[#0E5A6D] text-white'
                      : sc.sceneNumber < sceneIdx
                      ? 'bg-[#232830] text-slate-200 hover:bg-[#2C323B]'
                      : 'bg-[#1A1E24] text-slate-500 hover:bg-[#232830] hover:text-slate-300'
                  }`}
                >
                  {sc.sceneNumber}
                </button>
              );
            })}
            <span className="ml-2 hidden xl:inline text-[12.5px] font-medium text-slate-200">
              {currentScene.sceneNumber}. {currentScene.title}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11.5px]">
          <span className="rounded-[4px] border border-[#282D35] bg-[#111317] px-2.5 py-1 font-mono tabular-nums text-slate-300">
            {formatSimClock(simTimeSec)}
          </span>

          <div className="flex rounded-[4px] border border-[#282D35] overflow-hidden">
            {([1, 2, 4] as const).map((sp) => (
              <button
                key={sp}
                type="button"
                onClick={() => setSimSpeed(sp)}
                className={`px-2 py-1 font-mono ${simSpeed === sp ? 'bg-[#0E5A6D] text-white' : 'text-slate-400'}`}
              >
                {sp}x
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setAutoPlayDemo(!autoPlayDemo)}
            className={`rounded-[4px] border px-2.5 py-1 font-medium ${
              autoPlayDemo
                ? 'border-[#0E5A6D] bg-[#0E5A6D]/20 text-[#7DD3FC]'
                : 'border-[#282D35] text-slate-400'
            }`}
          >
            Auto-play: {autoPlayDemo ? 'On' : 'Off'}
          </button>

          <button
            type="button"
            onClick={prevScene}
            disabled={sceneIdx === 1}
            className="rounded-[4px] border border-[#282D35] bg-[#1A1E24] px-2.5 py-1 font-medium text-slate-200 hover:bg-[#232830] disabled:opacity-40"
          >
            Prev
          </button>
          <button
            type="button"
            onClick={togglePause}
            className={`rounded-[4px] border px-2.5 py-1 font-medium ${
              isPaused
                ? 'border-amber-500/60 bg-amber-500/20 text-amber-300'
                : 'border-[#282D35] bg-[#1A1E24] text-white'
            }`}
          >
            {isPaused ? 'Resume' : 'Pause'}
          </button>
          <button
            type="button"
            onClick={nextScene}
            disabled={sceneIdx === 7}
            className="rounded-[4px] border border-[#282D35] bg-[#1A1E24] px-2.5 py-1 font-medium text-slate-200 hover:bg-[#232830] disabled:opacity-40"
          >
            Next
          </button>
          <button
            type="button"
            onClick={() => restartSimulation(true)}
            className="rounded-[4px] border border-[#282D35] bg-[#1A1E24] px-2.5 py-1 font-medium text-slate-300 hover:bg-[#232830]"
          >
            Restart
          </button>

          <div className="flex items-center gap-1.5 border-l border-[#282D35] pl-2">
            <button
              type="button"
              onClick={toggleMute}
              className={`rounded-[4px] border px-2 py-1 font-medium ${
                muted ? 'border-red-500/50 text-red-300' : 'border-[#282D35] text-slate-200'
              }`}
            >
              {muted ? 'Muted' : 'Audio'}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={volume}
              onChange={(e) => setVolume(Number(e.target.value))}
              aria-label="Master Volume"
              className="w-14 accent-[#0EA5E9]"
            />
            <button
              type="button"
              onClick={toggleSfx}
              className={`rounded-[4px] border px-2 py-1 font-medium ${
                sfxEnabled ? 'border-[#0E5A6D] text-[#7DD3FC]' : 'border-[#282D35] text-slate-500'
              }`}
            >
              SFX
            </button>
            <button
              type="button"
              onClick={toggleNarration}
              className={`rounded-[4px] border px-2 py-1 font-medium ${
                narrationEnabled ? 'border-[#0E5A6D] text-[#7DD3FC]' : 'border-[#282D35] text-slate-500'
              }`}
            >
              Voice
            </button>
          </div>

          <button
            type="button"
            onClick={() => void toggleFullscreen()}
            className="rounded-[4px] border border-[#282D35] bg-[#1A1E24] px-2.5 py-1 font-medium text-slate-300 hover:bg-[#232830]"
          >
            {isFullscreen ? 'Exit FS' : 'Fullscreen'}
          </button>
          <button
            type="button"
            onClick={exitDemo}
            className="rounded-[4px] border border-[#2D333B] bg-[#232830] px-2.5 py-1 font-medium text-white hover:bg-[#2E3540]"
          >
            Exit to Platform
          </button>
        </div>
      </header>

      {/* Main Zero-Scroll Stage */}
      <main className="flex-1 min-h-0 p-3.5 lg:p-4 overflow-hidden">
        {sceneIdx === 1 && (
          <div className="grid h-full grid-cols-1 gap-3.5 lg:grid-cols-12">
            <div className="lg:col-span-8 h-full min-h-0">
              <MaharashtraNetworkMap
                shipments={shipments}
                selectedShipmentId={selectedShipmentId}
                selectedZoneId={selectedZoneId}
                onSelectShipment={setSelectedShipmentId}
                onSelectZone={setSelectedZoneId}
                showDemandExpansion={true}
                highlightVidarbha={true}
                dark={true}
              />
            </div>

            <div className="lg:col-span-4 flex flex-col justify-between rounded-[6px] border border-[#282D35] bg-[#181B20] p-4 min-h-0">
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-[#282D35] pb-2">
                  <span className="text-[12px] font-medium text-[#7DD3FC]">Scene 1 · Capacity constraint</span>
                  <ProvenanceBadge provenance="CASE_DATA" dark={true} />
                </div>

                <div>
                  <div className="text-[12.5px] font-medium text-amber-300">
                    Own the payload. Rent the wheels. Earn the infrastructure.
                  </div>
                  <h2 className="mt-1 text-[16px] font-semibold text-white">
                    +33% growth meets a 96% peak-loaded network
                  </h2>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-[5px] border border-[#282D35] bg-[#111317] p-3">
                    <div className="text-[11px] text-slate-400">Annual doses</div>
                    <div className="mt-0.5 text-[18px] font-semibold tabular-nums text-white">
                      {CASE_OPERATIONS.annualVolumeLakhDoses.toFixed(1)} Lakh
                    </div>
                  </div>
                  <div className="rounded-[5px] border border-[#282D35] bg-[#111317] p-3">
                    <div className="text-[11px] text-slate-400">Peak utilisation</div>
                    <div className="mt-0.5 text-[18px] font-semibold tabular-nums text-amber-400">
                      {CASE_OPERATIONS.derivedPeakUtilizationPct.toFixed(0)}%
                    </div>
                  </div>
                  <div className="rounded-[5px] border border-[#282D35] bg-[#111317] p-3">
                    <div className="text-[11px] text-slate-400">Additional demand</div>
                    <div className="mt-0.5 text-[18px] font-semibold tabular-nums text-[#38BDF8]">
                      +{CASE_OPERATIONS.potentialAdditionalDemandLakhDoses.toFixed(1)} Lakh
                    </div>
                  </div>
                  <div className="rounded-[5px] border border-[#282D35] bg-[#111317] p-3">
                    <div className="text-[11px] text-slate-400">Peak capacity gap</div>
                    <div className="mt-0.5 text-[18px] font-semibold tabular-nums text-red-400">
                      {CASE_OPERATIONS.derivedPeakCapacityGapLakhDoses.toFixed(1)} Lakh
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[11.5px] font-medium text-slate-400">
                    Zone demand growth (Nagpur–Vidarbha = 50%)
                  </div>
                  {CASE_ZONES.map((z) => (
                    <div
                      key={z.id}
                      className={`rounded-[5px] border p-2.5 text-[12px] ${
                        z.id === 'nagpur_vidarbha'
                          ? 'border-amber-500/60 bg-amber-500/10'
                          : 'border-[#282D35] bg-[#111317]'
                      }`}
                    >
                      <div className="flex justify-between font-medium">
                        <span className="text-white">{z.name}</span>
                        <span className="font-mono tabular-nums text-[#7DD3FC]">
                          {z.existingDosesLakh.toFixed(1)}L + {z.additionalDosesLakh.toFixed(1)}L ({z.shareOfAdditionalPct}%)
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => goToScene(2)}
                className="w-full rounded-[5px] bg-[#0E5A6D] py-2 text-[12.5px] font-medium text-white hover:bg-[#0A4655]"
              >
                Launch dual-scenario disruption →
              </button>
            </div>
          </div>
        )}

        {sceneIdx === 2 && (
          <div className="grid h-full grid-cols-1 gap-3.5 lg:grid-cols-12">
            <div className="lg:col-span-4 flex flex-col justify-between rounded-[6px] border border-amber-500/40 bg-[#181B20] p-4 min-h-0">
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-[#282D35] pb-2">
                  <span className="text-[12px] font-semibold text-amber-400">Left · Existing VLL model</span>
                  <ProvenanceBadge provenance="SIMULATED" dark={true} />
                </div>
                <div className="text-[12px] text-slate-300">
                  Identical Pune → Nagpur route, +34.5°C ambient load, and reefer fault timing.
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-[5px] border border-[#282D35] bg-[#111317] p-2.5">
                    <div className="text-[11px] text-slate-400">Compartment</div>
                    <div className="font-mono text-[18px] font-semibold tabular-nums text-amber-300">
                      +{dualScenario.legacy.compartmentTempC.toFixed(1)}°C
                    </div>
                  </div>
                  <div className="rounded-[5px] border border-[#282D35] bg-[#111317] p-2.5">
                    <div className="text-[11px] text-slate-400">Payload (unmonitored)</div>
                    <div
                      className={`font-mono text-[18px] font-semibold tabular-nums ${
                        dualScenario.legacy.payloadTempC > 8 ? 'text-red-400' : 'text-amber-300'
                      }`}
                    >
                      +{dualScenario.legacy.payloadTempC.toFixed(1)}°C
                    </div>
                  </div>
                </div>
                <div className="rounded-[5px] border border-[#282D35] bg-[#111317] p-3 text-[12px] space-y-1.5 text-slate-300">
                  <div>• Pack-out: {dualScenario.legacy.packoutName}</div>
                  <div>• Independent logger: <span className="font-medium text-red-400">None</span></div>
                  <div>• Readiness check: <span className="font-medium text-red-400">None (38m lag)</span></div>
                </div>
              </div>
              <div className="rounded-[5px] border border-[#282D35] bg-[#111317] p-2.5 text-[11.5px] text-slate-400">
                Both scenarios evolve compartment and payload temperatures dynamically from identical starting states.
              </div>
            </div>

            <div className="lg:col-span-4 h-full min-h-0 rounded-[6px] overflow-hidden border border-[#282D35]">
              <ColdChainTwin3D
                cargoTempC={primaryShip.cargoTempC}
                payloadTempC={primaryShip.payloadTempC}
                ambientTempC={primaryShip.ambientTempC}
                refrigerationStatus={primaryShip.refrigerationStatus}
                doorStatus={primaryShip.doorStatus}
                cameraPreset={twinCameraPreset}
                cutawayEnabled={twinCutawayEnabled}
                isPaused={isPaused}
                batchId={primaryShip.batchId}
                shipmentId={primaryShip.id}
                waitingAtBay={receivingBay.arrivedAtBay && !receivingBay.personnelAvailable}
                dark={true}
              />
            </div>

            <div className="lg:col-span-4 flex flex-col justify-between rounded-[6px] border border-[#0E5A6D] bg-[#181B20] p-4 min-h-0">
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-[#282D35] pb-2">
                  <span className="text-[12px] font-semibold text-[#7DD3FC]">Right · VITA payload-controlled</span>
                  <ProvenanceBadge provenance="SIMULATED" dark={true} />
                </div>
                <div className="text-[12px] text-slate-300">
                  Partner wheels (<span className="font-mono">{primaryShip.partnerId}</span>) · VITA-owned shipper &amp; logger.
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-[5px] border border-[#282D35] bg-[#111317] p-2.5">
                    <div className="text-[11px] text-slate-400">Compartment</div>
                    <div className="font-mono text-[18px] font-semibold tabular-nums text-amber-300">
                      +{dualScenario.vita.compartmentTempC.toFixed(1)}°C
                    </div>
                  </div>
                  <div className="rounded-[5px] border border-[#0E5A6D] bg-[#111317] p-2.5">
                    <div className="text-[11px] text-[#7DD3FC]">Payload core</div>
                    <div
                      className={`font-mono text-[18px] font-semibold tabular-nums ${
                        dualScenario.vita.payloadTempC > 8 ? 'text-red-400' : 'text-emerald-400'
                      }`}
                    >
                      +{dualScenario.vita.payloadTempC.toFixed(1)}°C
                    </div>
                  </div>
                </div>
                <div className="rounded-[5px] border border-[#282D35] bg-[#111317] p-3 text-[12px] space-y-1.5 text-slate-300">
                  <div>• Pack-out: {packout.name}</div>
                  <div>• Window: {packEval.remainingHours.toFixed(1)}h / {packout.qualificationDurationHours}h left</div>
                  <div>• Independent logger: <span className="font-medium text-emerald-400">Active &amp; calibrated</span></div>
                </div>
              </div>
              <div className="rounded-[5px] border border-[#282D35] bg-[#111317] p-2.5">
                <TempTrendChart history={primaryShip.telemetryHistory} dark={true} height={118} compact={true} />
              </div>
            </div>
          </div>
        )}

        {sceneIdx === 3 && (
          <div className="grid h-full grid-cols-1 gap-3.5 lg:grid-cols-12">
            <div className="lg:col-span-6 h-full min-h-0 rounded-[6px] overflow-hidden border border-[#282D35]">
              <ColdChainTwin3D
                cargoTempC={primaryShip.cargoTempC}
                payloadTempC={primaryShip.payloadTempC}
                ambientTempC={primaryShip.ambientTempC}
                refrigerationStatus={primaryShip.refrigerationStatus}
                doorStatus={primaryShip.doorStatus}
                cameraPreset={twinCameraPreset}
                cutawayEnabled={true}
                isPaused={isPaused}
                batchId={primaryShip.batchId}
                shipmentId={primaryShip.id}
                waitingAtBay={receivingBay.arrivedAtBay && !receivingBay.personnelAvailable}
                dark={true}
                onSelectCameraPreset={setTwinCameraPreset}
              />
            </div>

            <div className="lg:col-span-6 flex flex-col justify-between rounded-[6px] border border-[#282D35] bg-[#181B20] p-4 min-h-0">
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-[#282D35] pb-2">
                  <span className="text-[12px] font-semibold text-amber-400">
                    Scene 3 · Shipper cutaway &amp; hospital receiving bay wait
                  </span>
                  <ProvenanceBadge provenance="SIMULATED" dark={true} />
                </div>

                <div className="grid grid-cols-2 gap-3 text-[12px]">
                  <div className="rounded-[5px] border border-red-500/45 bg-red-950/25 p-3">
                    <div className="font-medium text-red-300">Left: Legacy VLL</div>
                    <div className="mt-1 font-mono text-[15px] font-semibold tabular-nums text-white">
                      Comp +{dualScenario.legacy.compartmentTempC.toFixed(1)}°C | Payload +{dualScenario.legacy.payloadTempC.toFixed(1)}°C
                    </div>
                    <div className="mt-1 text-[11.5px] text-red-200">
                      {dualScenario.legacy.excursionOccurred
                        ? 'Excursion breached >+8.0°C (unmitigated)'
                        : 'Rapid heat ingress through unqualified EPS foam'}
                    </div>
                  </div>

                  <div className="rounded-[5px] border border-[#0E5A6D] bg-[#0E5A6D]/18 p-3">
                    <div className="font-medium text-[#7DD3FC]">Right: VITA payload-controlled</div>
                    <div className="mt-1 font-mono text-[15px] font-semibold tabular-nums text-white">
                      Comp +{dualScenario.vita.compartmentTempC.toFixed(1)}°C | Payload +{dualScenario.vita.payloadTempC.toFixed(1)}°C
                    </div>
                    <div className="mt-1 text-[11.5px] text-slate-200">
                      VIP + PCM coolant buffer slows payload drift (never guaranteed immune)
                    </div>
                  </div>
                </div>

                <div className="rounded-[5px] border border-[#282D35] bg-[#111317] p-3 space-y-2 text-[12px]">
                  <div className="flex justify-between font-medium text-amber-300">
                    <span>Hospital receiving bay: personnel unavailable</span>
                    <span className="font-mono tabular-nums">Wait: {receivingBay.waitMinutesElapsed.toFixed(0)} min</span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5 text-[11px] text-center">
                    <div className="rounded-[4px] border border-emerald-500/40 bg-emerald-950/30 p-1.5 text-emerald-300">24h Appt ✓</div>
                    <div className="rounded-[4px] border border-emerald-500/40 bg-emerald-950/30 p-1.5 text-emerald-300">2h ETA ✓</div>
                    <div
                      className={`rounded-[4px] border p-1.5 ${
                        receivingBay.driverDispatcherEscalated
                          ? 'border-amber-500 bg-amber-950/40 text-amber-300'
                          : 'border-[#282D35] text-slate-500'
                      }`}
                    >
                      30m Dispatch
                    </div>
                    <div
                      className={`rounded-[4px] border p-1.5 ${
                        receivingBay.customerAdminEscalated
                          ? 'border-red-500 bg-red-950/40 text-red-300'
                          : 'border-[#282D35] text-slate-500'
                      }`}
                    >
                      60m Admin
                    </div>
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Proposed operating thresholds (non-statutory): 60% window → plan contingency; 80% or ≥+7.0°C → activate relay.
                  </div>
                </div>

                <div className="rounded-[5px] border border-[#282D35] bg-[#111317] p-2.5">
                  <TempTrendChart history={primaryShip.telemetryHistory} dark={true} height={128} compact={true} />
                </div>
              </div>

              <button
                type="button"
                onClick={() => goToScene(4)}
                className="w-full rounded-[5px] bg-[#0E5A6D] py-2 text-[12.5px] font-medium text-white hover:bg-[#0A4655]"
              >
                Enter quality &amp; contingency gate →
              </button>
            </div>
          </div>
        )}

        {sceneIdx === 4 && (
          <div className="grid h-full grid-cols-1 gap-3.5 lg:grid-cols-12">
            <div className="lg:col-span-6 flex flex-col gap-3 min-h-0">
              <div className="h-[54%] min-h-0 rounded-[6px] overflow-hidden border border-[#282D35]">
                <ColdChainTwin3D
                  cargoTempC={primaryShip.cargoTempC}
                  payloadTempC={primaryShip.payloadTempC}
                  ambientTempC={primaryShip.ambientTempC}
                  refrigerationStatus={primaryShip.refrigerationStatus}
                  doorStatus={primaryShip.doorStatus}
                  cameraPreset={twinCameraPreset}
                  cutawayEnabled={true}
                  isPaused={isPaused}
                  batchId={primaryShip.batchId}
                  shipmentId={primaryShip.id}
                  waitingAtBay={receivingBay.arrivedAtBay && !receivingBay.personnelAvailable}
                  dark={true}
                />
              </div>
              <div className="h-[46%] min-h-0">
                <MaharashtraNetworkMap
                  shipments={shipments}
                  selectedShipmentId={DEMO_SHIPMENT_ID}
                  selectedZoneId={selectedZoneId}
                  onSelectShipment={setSelectedShipmentId}
                  onSelectZone={setSelectedZoneId}
                  contingencyActive={contingencyActivated}
                  dark={true}
                />
              </div>
            </div>

            <div className="lg:col-span-6 flex flex-col justify-between rounded-[6px] border border-[#282D35] bg-[#181B20] p-4 min-h-0 overflow-y-auto">
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-[#282D35] pb-2">
                  <div>
                    <span className="text-[11.5px] font-medium text-amber-400">
                      Scene 4 · {decisionPauseActive ? 'Paused at decision gate' : 'Contingency & QA workflow'}
                    </span>
                    <h2 className="text-[14.5px] font-semibold text-white">
                      Hold → Evidence → Manufacturer stability → QA disposition
                    </h2>
                  </div>
                  <div className="text-right font-mono text-[12px]">
                    <div>Comp: +{primaryShip.cargoTempC.toFixed(1)}°C</div>
                    <div className="text-emerald-400">Payload: +{primaryShip.payloadTempC.toFixed(1)}°C</div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[12px]">
                  <button
                    type="button"
                    onClick={selectContinueMonitoring}
                    className={`rounded-[5px] border p-2.5 text-left ${
                      monitoringOnlySelected ? 'border-amber-500 bg-amber-950/30' : 'border-[#282D35] bg-[#111317]'
                    }`}
                  >
                    <div className="font-semibold">Monitor only</div>
                    <div className="text-[11px] text-slate-400">Observe thermal drift without intervention</div>
                  </button>
                  <button
                    type="button"
                    onClick={contactVehicleOperator}
                    className={`rounded-[5px] border p-2.5 text-left ${
                      operatorContacted ? 'border-emerald-500/60 bg-emerald-950/30' : 'border-[#282D35] bg-[#111317]'
                    }`}
                  >
                    <div className="font-semibold">Contact 3PL driver</div>
                    <div className="text-[11px] text-slate-400">Verify VIP shipper seals intact</div>
                  </button>
                  <button
                    type="button"
                    onClick={activateContingencyTransfer}
                    className={`rounded-[5px] border p-2.5 text-left ${
                      contingencyActivated
                        ? 'border-emerald-500 bg-emerald-950/40'
                        : 'border-[#0E5A6D] bg-[#0E5A6D]/30'
                    }`}
                  >
                    <div className="font-semibold">Activate contingency relay</div>
                    <div className="text-[11px] text-slate-300">Reroute to Jalna–Washim (#CR-19)</div>
                  </button>
                  <button
                    type="button"
                    onClick={notifyQaAndPlaceHold}
                    className="rounded-[5px] border border-amber-500/60 bg-amber-950/25 p-2.5 text-left text-amber-200"
                  >
                    <div className="font-semibold">Confirm QA hold</div>
                    <div className="text-[11px] text-amber-300/80">Lock batch against release</div>
                  </button>
                </div>

                {contingencyActivated && (
                  <div className="rounded-[5px] border border-emerald-500/40 bg-[#111317] p-2.5 text-[11.5px]">
                    <div className="grid grid-cols-2 gap-1.5">
                      {TRANSFER_STEPS.map((lbl, idx) => (
                        <label key={lbl} className="flex items-center gap-1.5 text-slate-300 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={transferChecklist[idx]}
                            onChange={() => toggleTransferChecklistStep(idx as 0 | 1 | 2 | 3)}
                            className="accent-emerald-500"
                          />
                          <span>{lbl}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}

                <div className="rounded-[5px] border border-[#282D35] bg-[#111317] p-3 space-y-2 text-[12px]">
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <span className="font-medium text-slate-200">
                      Authorisation role (Operations &amp; Commercial blocked)
                    </span>
                    <div className="flex rounded-[4px] border border-[#282D35] overflow-hidden text-[11px]">
                      {([
                        { id: 'OPS_DISPATCH', label: 'Operations' },
                        { id: 'COMMERCIAL_LEAD', label: 'Commercial' },
                        { id: 'QA_LEAD', label: 'QA Lead' },
                      ] as const).map((r) => (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => setActiveActorRole(r.id)}
                          className={`px-2 py-0.5 font-medium ${
                            activeActorRole === r.id ? 'bg-[#0E5A6D] text-white' : 'text-slate-400'
                          }`}
                        >
                          {r.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {primaryInc && (
                    <div className="flex flex-wrap gap-1.5 text-[11.5px]">
                      <button
                        type="button"
                        onClick={() => collectIncidentEvidence(primaryInc.id)}
                        className={`rounded-[4px] border px-2.5 py-1 font-medium ${
                          primaryInc.evidenceCollected
                            ? 'border-emerald-500/60 text-emerald-300'
                            : 'border-[#282D35] text-slate-200'
                        }`}
                      >
                        {primaryInc.evidenceCollected ? 'Evidence collected ✓' : '1. Collect evidence'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setManufacturerStabilityInput(primaryInc.id, 'STABLE_WITHIN_BUDGET')}
                        className={`rounded-[4px] border px-2.5 py-1 font-medium ${
                          primaryInc.manufacturerStabilityInput === 'STABLE_WITHIN_BUDGET'
                            ? 'border-emerald-500/60 text-emerald-300'
                            : 'border-[#282D35] text-slate-200'
                        }`}
                      >
                        2. Stability: Within budget
                      </button>
                      <button
                        type="button"
                        onClick={() => setManufacturerStabilityInput(primaryInc.id, 'EXCEEDED_STABILITY_BUDGET')}
                        className={`rounded-[4px] border px-2.5 py-1 font-medium ${
                          primaryInc.manufacturerStabilityInput === 'EXCEEDED_STABILITY_BUDGET'
                            ? 'border-red-500/60 text-red-300'
                            : 'border-[#282D35] text-slate-200'
                        }`}
                      >
                        Exceeded budget
                      </button>
                    </div>
                  )}

                  <div className="grid grid-cols-3 gap-2 text-[11.5px] font-medium">
                    <button
                      type="button"
                      onClick={() =>
                        primaryInc &&
                        executeQaDisposition(
                          primaryInc.id,
                          'RELEASE_CONDITIONAL',
                          'Guided Demo: VIP shipper buffered payload; manufacturer stability budget confirmed.'
                        )
                      }
                      className="rounded-[4px] bg-emerald-700 py-1.5 text-white hover:bg-emerald-600"
                    >
                      QA release
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        primaryInc &&
                        executeQaDisposition(
                          primaryInc.id,
                          'CONTINUED_HOLD',
                          'Guided Demo: Continued hold pending secondary assay.'
                        )
                      }
                      className="rounded-[4px] bg-amber-700 py-1.5 text-white hover:bg-amber-600"
                    >
                      Continued hold
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        primaryInc &&
                        executeQaDisposition(
                          primaryInc.id,
                          'QUARANTINE_REJECT',
                          'Guided Demo: Batch rejected & quarantined.'
                        )
                      }
                      className="rounded-[4px] bg-red-700 py-1.5 text-white hover:bg-red-600"
                    >
                      Reject batch
                    </button>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => goToScene(5)}
                className="mt-2 w-full rounded-[5px] bg-[#0E5A6D] py-2 text-[12.5px] font-medium text-white hover:bg-[#0A4655]"
              >
                Inspect 7-point QAD &amp; partner governance →
              </button>
            </div>
          </div>
        )}

        {sceneIdx === 5 && (
          <div className="grid h-full grid-cols-1 gap-3.5 lg:grid-cols-12">
            <div className="lg:col-span-7 flex flex-col justify-between rounded-[6px] border border-[#282D35] bg-[#181B20] p-4 min-h-0">
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-[#282D35] pb-2">
                  <span className="text-[12px] font-semibold text-[#7DD3FC]">
                    Scene 5 · 7-point Quality-Assured Delivery (QAD)
                  </span>
                  <ProvenanceBadge provenance="ASSUMPTION" customLabel="No fabricated history" dark={true} />
                </div>

                <div className="rounded-[5px] border border-[#282D35] bg-[#111317] p-3.5 text-[12px]">
                  <div className="flex justify-between">
                    <span className="font-mono font-semibold text-white">VLL-DEMO-042 QAD verdict</span>
                    <span className={`font-semibold ${qadResult.qadPassed ? 'text-emerald-400' : 'text-red-400'}`}>
                      {qadResult.verdictLabel} ({qadResult.rawChecksPassed}/7)
                    </span>
                  </div>
                  <div className="mt-2.5 grid grid-cols-2 gap-2">
                    {[
                      ['1. On-time delivery', qadResult.checks.onTimeDelivery],
                      ['2. Complete temp records', qadResult.checks.completeTemperatureRecords],
                      ['3. Valid logger calibration', qadResult.checks.validLoggerCalibration],
                      ['4. Signed handover', qadResult.checks.signedHandover],
                      ['5. Required QA disposition', qadResult.checks.requiredQualityDisposition],
                      ['6. Batch traceability', qadResult.checks.batchTraceability],
                      ['7. Delivery confirmation', qadResult.checks.deliveryConfirmation],
                    ].map(([lbl, ok]) => (
                      <div key={String(lbl)} className="flex justify-between rounded-[4px] border border-[#282D35] px-2.5 py-1.5">
                        <span className="text-slate-300">{lbl}</span>
                        <span className={`font-medium ${ok ? 'text-emerald-400' : 'text-red-400'}`}>
                          {ok ? 'Pass' : 'Fail'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-[5px] border border-amber-500/40 bg-amber-950/20 p-3 text-[12px] text-amber-200">
                  Historical QAD baseline is explicitly omitted rather than fabricated. Mandatory quality failures override high raw aggregate scores.
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 flex flex-col justify-between rounded-[6px] border border-[#282D35] bg-[#181B20] p-4 min-h-0">
              <div className="space-y-3">
                <div className="border-b border-[#282D35] pb-2 text-[12px] font-semibold text-[#7DD3FC]">
                  Partner-controlled transport (Rent the wheels)
                </div>
                <p className="text-[12px] text-slate-300">
                  3PL partners haul the truck while VITA retains payload logger, escalation, and QA disposition control. Ineligible partners are blocked at dispatch.
                </p>
                <div className="space-y-2 text-[12px]">
                  {partners.map((p) => {
                    const ev = evaluatePartnerQualification(p);
                    return (
                      <div key={p.id} className="rounded-[5px] border border-[#282D35] bg-[#111317] p-2.5">
                        <div className="flex justify-between font-medium">
                          <span className="text-white">{p.name}</span>
                          <span className={`text-[11px] font-semibold ${ev.eligibleToHaul ? 'text-emerald-400' : 'text-red-400'}`}>
                            {ev.computedStatus}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-400">
                          Aggregate: {ev.aggregateScore}% {ev.blockingReason ? `· ${ev.blockingReason}` : ''}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
              <button
                type="button"
                onClick={() => goToScene(6)}
                className="w-full rounded-[5px] bg-[#0E5A6D] py-2 text-[12.5px] font-medium text-white hover:bg-[#0A4655]"
              >
                Evaluate capital gate (Official vs. Scenario S) →
              </button>
            </div>
          </div>
        )}

        {sceneIdx === 6 && (
          <div className="grid h-full grid-cols-1 gap-3.5 lg:grid-cols-12">
            <div className="lg:col-span-5 flex flex-col justify-between rounded-[6px] border border-[#282D35] bg-[#181B20] p-4 min-h-0">
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-[#282D35] pb-2">
                  <span className="text-[12px] font-semibold text-[#7DD3FC]">Scene 6 · Official vs. Scenario S</span>
                  <div className="flex rounded-[4px] border border-[#282D35] overflow-hidden text-[11px] font-medium">
                    <button
                      type="button"
                      onClick={() => updateInvestmentInputs({ scenarioMode: 'OFFICIAL', outsourcingPremiumPct: 22 })}
                      className={`px-2.5 py-0.5 ${
                        invInputs.scenarioMode === 'OFFICIAL' ? 'bg-[#0E5A6D] text-white' : 'text-slate-400'
                      }`}
                    >
                      Official
                    </button>
                    <button
                      type="button"
                      onClick={() => updateInvestmentInputs({ scenarioMode: 'SCENARIO_S', outsourcingPremiumPct: 18 })}
                      className={`px-2.5 py-0.5 ${
                        invInputs.scenarioMode === 'SCENARIO_S' ? 'bg-[#0E5A6D] text-white' : 'text-slate-400'
                      }`}
                    >
                      Scenario S
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {CASE_STRATEGIC_ALTERNATIVES.map((alt) => (
                    <button
                      key={alt.id}
                      type="button"
                      onClick={() => updateInvestmentInputs({ selectedOption: alt.id, capexOverrideCrore: null })}
                      className={`rounded-[5px] border p-2 text-left text-[11.5px] ${
                        invInputs.selectedOption === alt.id
                          ? 'border-[#0EA5E9] bg-[#0E5A6D]/35 text-white'
                          : 'border-[#282D35] bg-[#111317] text-slate-400'
                      }`}
                    >
                      <div className="capitalize font-semibold">{alt.id}</div>
                      <div className="mt-0.5 font-mono text-slate-300">₹{alt.capexCrore.toFixed(1)} Cr</div>
                    </button>
                  ))}
                </div>

                <div className="space-y-2.5 text-[12px]">
                  {[
                    {
                      label: 'Demand realisation',
                      val: `${invInputs.demandRealizationPct}%`,
                      min: 25,
                      max: 125,
                      num: invInputs.demandRealizationPct,
                      fn: (v: number) => updateInvestmentInputs({ demandRealizationPct: v }),
                    },
                    {
                      label: 'Manufacturer commitment',
                      val: `${invInputs.manufacturerCommitmentPct}%`,
                      min: 20,
                      max: 100,
                      num: invInputs.manufacturerCommitmentPct,
                      fn: (v: number) => updateInvestmentInputs({ manufacturerCommitmentPct: v }),
                    },
                    {
                      label: 'Partner reliability',
                      val: `${invInputs.partnerReliabilityPct}%`,
                      min: 70,
                      max: 100,
                      num: invInputs.partnerReliabilityPct,
                      fn: (v: number) => updateInvestmentInputs({ partnerReliabilityPct: v }),
                    },
                  ].map((s) => (
                    <div key={s.label}>
                      <div className="flex justify-between">
                        <span className="text-slate-300">{s.label}</span>
                        <span className="font-mono text-white tabular-nums">{s.val}</span>
                      </div>
                      <input
                        type="range"
                        min={s.min}
                        max={s.max}
                        value={s.num}
                        onChange={(e) => s.fn(Number(e.target.value))}
                        className="w-full accent-[#0EA5E9]"
                      />
                    </div>
                  ))}
                </div>

                <div className="rounded-[5px] border border-purple-500/40 bg-purple-950/25 p-2.5 text-[11.5px] text-purple-200">
                  <span className="font-semibold">Research JSON ready: </span>
                  {invOutputs.activeSchemaLabel}. Missing NPV inputs disclosed without fabrication.
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 flex flex-col justify-between rounded-[6px] border border-[#282D35] bg-[#181B20] p-4 min-h-0">
              <div className="space-y-3">
                <div className="rounded-[5px] border border-[#0E5A6D] bg-[#111317] p-3">
                  <div className="text-[11px] font-medium text-[#7DD3FC]">Recommended infrastructure posture</div>
                  <div className="mt-0.5 text-[15px] font-semibold text-white">{invOutputs.postureTitle}</div>
                  <div className="mt-1 font-mono text-[11px] text-emerald-400">{invOutputs.recommendedPosture}</div>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div className="rounded-[5px] border border-[#282D35] bg-[#111317] p-2.5">
                    <div className="text-[11px] text-slate-400">Total volume</div>
                    <div className="text-[16px] font-semibold tabular-nums">{invOutputs.expectedTotalVolumeLakh.toFixed(2)}L</div>
                  </div>
                  <div className="rounded-[5px] border border-[#282D35] bg-[#111317] p-2.5">
                    <div className="text-[11px] text-slate-400">Incremental revenue</div>
                    <div className="text-[16px] font-semibold tabular-nums text-[#38BDF8]">
                      +₹{invOutputs.incrementalRevenueCrore.toFixed(2)} Cr
                    </div>
                  </div>
                  <div className="rounded-[5px] border border-[#282D35] bg-[#111317] p-2.5">
                    <div className="text-[11px] text-slate-400">CapEx / ceiling</div>
                    <div className="text-[16px] font-semibold tabular-nums">
                      ₹{invOutputs.activeCapexCrore.toFixed(1)} / {CASE_FINANCIALS.strategicInvestmentCeilingCrore} Cr
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {invOutputs.stageGates.map((g) => (
                    <div key={g.stage} className="rounded-[5px] border border-[#282D35] bg-[#111317] p-2.5 text-[12px]">
                      <div className="flex justify-between font-semibold">
                        <span>{g.stage}. {g.name}</span>
                        <span
                          className={`text-[11px] ${
                            g.status === 'PASS'
                              ? 'text-emerald-400'
                              : g.status === 'CONDITIONAL'
                              ? 'text-amber-400'
                              : 'text-red-400'
                          }`}
                        >
                          {g.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => goToScene(7)}
                className="w-full rounded-[5px] bg-[#0E5A6D] py-2 text-[12.5px] font-medium text-white hover:bg-[#0A4655]"
              >
                View executive outcome →
              </button>
            </div>
          </div>
        )}

        {sceneIdx === 7 && (
          <div className="grid h-full grid-cols-1 gap-3.5 lg:grid-cols-12">
            <div className="lg:col-span-6 h-full min-h-0">
              <MaharashtraNetworkMap
                shipments={shipments}
                selectedShipmentId={DEMO_SHIPMENT_ID}
                selectedZoneId={selectedZoneId}
                onSelectShipment={setSelectedShipmentId}
                onSelectZone={setSelectedZoneId}
                showDemandExpansion={true}
                contingencyActive={contingencyActivated}
                dark={true}
              />
            </div>

            <div className="lg:col-span-6 flex flex-col justify-between rounded-[6px] border border-[#282D35] bg-[#181B20] p-5 min-h-0">
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-[#282D35] pb-2">
                  <span className="text-[12px] font-semibold text-emerald-400">
                    Scene 7 · Executive outcome summary
                  </span>
                  <ProvenanceBadge provenance="SIMULATED" dark={true} />
                </div>

                <div className="grid grid-cols-2 gap-3 text-[12px]">
                  <div className="rounded-[5px] border border-[#282D35] bg-[#111317] p-3">
                    <div className="text-[11px] text-slate-400">Strategic posture</div>
                    <div className="mt-1 font-semibold text-[#7DD3FC]">{invOutputs.recommendedPosture}</div>
                  </div>
                  <div className="rounded-[5px] border border-[#282D35] bg-[#111317] p-3">
                    <div className="text-[11px] text-slate-400">QAD verdict (VLL-DEMO-042)</div>
                    <div className="mt-1 font-mono font-semibold text-white">{qadResult.verdictLabel}</div>
                  </div>
                  <div className="rounded-[5px] border border-[#282D35] bg-[#111317] p-3">
                    <div className="text-[11px] text-slate-400">QA disposition</div>
                    <div className="mt-1 font-mono font-semibold text-emerald-400">{primaryShip.disposition}</div>
                  </div>
                  <div className="rounded-[5px] border border-[#282D35] bg-[#111317] p-3">
                    <div className="text-[11px] text-slate-400">Partner governance</div>
                    <div className="mt-1 font-semibold text-white">
                      {partners.filter((p) => evaluatePartnerQualification(p).eligibleToHaul).length}/{partners.length} Eligible (1 Blocked)
                    </div>
                  </div>
                </div>

                <div className="border-t border-b border-[#282D35] py-5 text-center">
                  <div className="text-[22px] font-bold tracking-[0.22em] text-white">VITA</div>
                  <div className="mt-1.5 text-[14px] font-medium text-[#7DD3FC]">
                    Own the payload. Rent the wheels. Earn the infrastructure.
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-[12.5px] font-medium">
                <button
                  type="button"
                  onClick={() => restartSimulation(true)}
                  className="rounded-[5px] border border-[#282D35] bg-[#111317] py-2 text-white hover:bg-[#232830]"
                >
                  Replay demo
                </button>
                <button
                  type="button"
                  onClick={() => {
                    exitDemo();
                    setActiveModule('reports');
                  }}
                  className="rounded-[5px] border border-[#0E5A6D] bg-[#0E5A6D]/25 py-2 text-[#7DD3FC] hover:bg-[#0E5A6D]/40"
                >
                  Inspect incident report
                </button>
                <button
                  type="button"
                  onClick={exitDemo}
                  className="rounded-[5px] bg-[#0E5A6D] py-2 text-white hover:bg-[#0A4655]"
                >
                  Explore full platform
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      <footer className="border-t border-[#282D35] bg-[#16191D] px-5 py-2">
        <div className="flex items-center justify-between gap-4 text-[12px]">
          <p className="truncate text-slate-200">{activeCaption || currentScene.narration}</p>
          <span className="shrink-0 text-[11px] text-slate-400">
            Space: Pause · 1–7: Scenes · M: Mute · R: Restart · F: Fullscreen · Esc: Exit
          </span>
        </div>
        <div className="mt-1.5 h-1 w-full bg-[#232830]">
          <div className="h-full bg-[#0EA5E9] transition-all duration-200" style={{ width: `${progressPct}%` }} />
        </div>
      </footer>
    </div>
  );
};
