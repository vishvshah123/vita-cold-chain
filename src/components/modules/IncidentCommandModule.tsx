import React, { useState } from 'react';
import type { ManufacturerStabilityInput } from '../../config/types';
import { useVitaStore } from '../../store/useVitaStore';
import { ProvenanceBadge } from '../shared/ProvenanceBadge';
import { TempTrendChart } from '../shared/TempTrendChart';

const TRANSFER_CHECKLIST_LABELS = [
  '1. Backup reefer unit #CR-19 pre-cooled to +4.2°C & probe verified',
  '2. Chain-of-custody electronic seal handoff signed',
  '3. Batch VAC-MH-2026-084B telemetry logger paired to relay unit',
  '4. Rear-door bay transfer completed within 4-min exposure cap',
] as const;

export const IncidentCommandModule: React.FC = () => {
  const incidents = useVitaStore((s) => s.incidents);
  const shipments = useVitaStore((s) => s.shipments);
  const simTimeSec = useVitaStore((s) => s.simTimeSec);
  const activeActorRole = useVitaStore((s) => s.activeActorRole);
  const setActiveActorRole = useVitaStore((s) => s.setActiveActorRole);
  const transferChecklist = useVitaStore((s) => s.transferChecklist);
  const operatorContacted = useVitaStore((s) => s.operatorContacted);
  const contingencyActivated = useVitaStore((s) => s.contingencyActivated);

  const injectRefrigerationFault = useVitaStore((s) => s.injectRefrigerationFault);
  const acknowledgeIncident = useVitaStore((s) => s.acknowledgeIncident);
  const collectIncidentEvidence = useVitaStore((s) => s.collectIncidentEvidence);
  const setManufacturerStabilityInput = useVitaStore((s) => s.setManufacturerStabilityInput);
  const contactVehicleOperator = useVitaStore((s) => s.contactVehicleOperator);
  const activateContingencyTransfer = useVitaStore((s) => s.activateContingencyTransfer);
  const toggleTransferChecklistStep = useVitaStore((s) => s.toggleTransferChecklistStep);
  const notifyQaAndPlaceHold = useVitaStore((s) => s.notifyQaAndPlaceHold);
  const executeQaDisposition = useVitaStore((s) => s.executeQaDisposition);

  const [qaNotes, setQaNotes] = useState(
    'VIP shipper insulated payload core; manufacturer stability input reviewed before authorised QA disposition.'
  );
  const [qaFeedback, setQaFeedback] = useState<string | null>(null);

  const activeIncident = incidents[0] ?? null;
  const targetShipment =
    shipments.find((s) => s.id === (activeIncident?.shipmentId ?? 'VLL-DEMO-042')) ?? shipments[0];

  const handleQaDecision = (
    disp: 'RELEASE_CONDITIONAL' | 'CONTINUED_HOLD' | 'QUARANTINE_REJECT'
  ) => {
    if (!activeIncident) return;
    const res = executeQaDisposition(activeIncident.id, disp, qaNotes);
    setQaFeedback(res.message);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[6px] border border-[#E5E7EB] bg-white px-5 py-3">
        <div className="flex items-center gap-2.5">
          <h2 className="text-[14px] font-semibold text-[#111827]">
            Incident Command &amp; 5-Stage QA Disposition
          </h2>
          <ProvenanceBadge provenance="SIMULATED" />
        </div>

        <div className="flex items-center gap-2.5">
          <span className="text-[12px] text-[#6B7280]">Authorisation role:</span>
          <div className="flex rounded-[5px] border border-[#E5E7EB] overflow-hidden">
            {([
              { id: 'OPS_DISPATCH', label: 'Operations' },
              { id: 'COMMERCIAL_LEAD', label: 'Commercial' },
              { id: 'QA_LEAD', label: 'QA Lead' },
            ] as const).map((role) => (
              <button
                key={role.id}
                type="button"
                onClick={() => setActiveActorRole(role.id)}
                className={`px-3 py-1 text-[12px] font-medium ${
                  activeActorRole === role.id
                    ? role.id === 'QA_LEAD'
                      ? 'bg-[#0E5A6D] text-white'
                      : 'bg-[#16191D] text-white'
                    : 'bg-white text-[#4B5563] hover:bg-[#F9FAFB]'
                }`}
              >
                {role.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {!activeIncident ? (
        <div className="rounded-[6px] border border-[#E5E7EB] bg-white p-8 text-center">
          <p className="text-[13.5px] font-semibold text-[#111827]">No active temperature excursions</p>
          <p className="mt-1.5 text-[12.5px] text-[#6B7280]">
            Workflow: Excursion detected → Shipment hold → Evidence collection → Manufacturer stability input → Authorised QA disposition.
          </p>
          <button
            type="button"
            onClick={injectRefrigerationFault}
            className="mt-4 rounded-[5px] border border-[#FCD34D] bg-[#FFFBEB] px-4 py-2 text-[12.5px] font-medium text-[#92400E] hover:bg-[#FEF3C7]"
          >
            Inject simulated refrigeration fault on VLL-DEMO-042
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-5">
            <div className="rounded-[6px] border border-[#E5E7EB] bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E7EB] pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[14px] font-semibold text-[#111827]">{activeIncident.id}</span>
                    <span className="rounded-[4px] bg-[#FEF2F2] px-2 py-0.5 text-[11px] font-semibold text-[#DC2626]">
                      {activeIncident.severity}
                    </span>
                    <span className="rounded-[4px] border border-[#E5E7EB] bg-[#F9FAFB] px-2 py-0.5 text-[11px] font-medium text-[#374151]">
                      {activeIncident.status}
                    </span>
                  </div>
                  <div className="mt-1 text-[12px] text-[#6B7280]">
                    Shipment <span className="font-mono">{activeIncident.shipmentId}</span> · Batch{' '}
                    <span className="font-mono">{activeIncident.batchId}</span>
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-[11px] text-[#6B7280]">Ack timer (Target ≤15m)</div>
                  <div className="font-mono text-[13.5px] font-semibold tabular-nums text-[#111827]">
                    {activeIncident.acknowledgedAtSimSec !== null
                      ? `Acked (${Math.round(activeIncident.acknowledgedAtSimSec - activeIncident.createdAtSimSec)}s sim)`
                      : `Open ${Math.round(simTimeSec - activeIncident.createdAtSimSec)}s`}
                  </div>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2 rounded-[5px] border border-[#E5E7EB] bg-[#F9FAFB] p-3 text-[12px]">
                <div>
                  <span className="text-[#6B7280]">Compartment peak:</span>{' '}
                  <span className="font-mono font-semibold text-[#DC2626] tabular-nums">
                    +{activeIncident.peakTempC.toFixed(1)}°C
                  </span>
                </div>
                <div>
                  <span className="text-[#6B7280]">Payload peak:</span>{' '}
                  <span className="font-mono font-semibold text-[#0E5A6D] tabular-nums">
                    +{activeIncident.peakPayloadTempC.toFixed(1)}°C
                  </span>
                </div>
                <div>
                  <span className="text-[#6B7280]">Duration:</span>{' '}
                  <span className="font-mono tabular-nums">{activeIncident.excursionDurationSec.toFixed(0)}s sim</span>
                </div>
              </div>

              <div className="mt-3">
                <TempTrendChart history={targetShipment.telemetryHistory} height={155} />
              </div>

              <div className="mt-4 flex flex-wrap gap-2 border-t border-[#E5E7EB] pt-3">
                {activeIncident.acknowledgedAtSimSec === null && (
                  <button
                    type="button"
                    onClick={() => acknowledgeIncident(activeIncident.id)}
                    className="rounded-[5px] bg-[#16191D] px-3 py-1.5 text-[12px] font-medium text-white"
                  >
                    Acknowledge alarm
                  </button>
                )}
                <button
                  type="button"
                  disabled={operatorContacted}
                  onClick={contactVehicleOperator}
                  className="rounded-[5px] border border-[#D1D5DB] bg-white px-3 py-1.5 text-[12px] font-medium text-[#111827] disabled:opacity-50"
                >
                  {operatorContacted ? '3PL driver briefed' : 'Contact 3PL driver'}
                </button>
                <button
                  type="button"
                  disabled={contingencyActivated}
                  onClick={activateContingencyTransfer}
                  className="rounded-[5px] bg-[#0E5A6D] px-3 py-1.5 text-[12px] font-medium text-white disabled:opacity-50"
                >
                  {contingencyActivated ? 'Contingency active' : 'Activate contingency transfer'}
                </button>
                <button
                  type="button"
                  onClick={notifyQaAndPlaceHold}
                  className="rounded-[5px] border border-[#FCD34D] bg-[#FFFBEB] px-3 py-1.5 text-[12px] font-medium text-[#92400E]"
                >
                  Confirm hold
                </button>
              </div>
            </div>

            <div className="rounded-[6px] border border-[#E5E7EB] bg-white p-5 space-y-2.5">
              <div className="text-[12.5px] font-semibold text-[#111827]">Escalation chronology &amp; CAPA</div>
              <ul className="space-y-1.5 text-[12px] text-[#374151]">
                {activeIncident.escalationHistory.map((item, idx) => (
                  <li key={idx} className="border-l-2 border-[#0E5A6D] pl-3 py-0.5">
                    {item}
                  </li>
                ))}
                {activeIncident.correctiveActions.map((act, idx) => (
                  <li key={`c-${idx}`} className="border-l-2 border-[#059669] pl-3 py-0.5">
                    {act}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-5">
            <div className="rounded-[6px] border border-[#E5E7EB] bg-white p-5">
              <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-2.5">
                <span className="text-[13px] font-semibold text-[#111827]">Validated transfer checklist</span>
                <span className="text-[11.5px] font-medium text-[#0E5A6D]">
                  {transferChecklist.filter(Boolean).length} of 4 verified
                </span>
              </div>
              <div className="mt-3 space-y-2">
                {TRANSFER_CHECKLIST_LABELS.map((label, idx) => (
                  <label
                    key={label}
                    className="flex items-start gap-2.5 rounded-[5px] border border-[#E5E7EB] bg-[#F9FAFB] p-2.5 text-[12px] cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={transferChecklist[idx]}
                      onChange={() => toggleTransferChecklistStep(idx as 0 | 1 | 2 | 3)}
                      className="mt-0.5 accent-[#0E5A6D]"
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="rounded-[6px] border border-[#E5E7EB] bg-white p-5 space-y-3">
              <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-2.5">
                <span className="text-[13px] font-semibold text-[#111827]">5-stage quality disposition</span>
                <span className="text-[11.5px] font-medium text-[#B45309]">QA Lead only</span>
              </div>

              <div className="flex items-center justify-between rounded-[5px] border border-[#E5E7EB] bg-[#F9FAFB] p-2.5 text-[12px]">
                <span>Step 3: Logger evidence collection</span>
                <button
                  type="button"
                  disabled={activeIncident.evidenceCollected}
                  onClick={() => collectIncidentEvidence(activeIncident.id)}
                  className={`rounded-[4px] border px-2.5 py-1 text-[11.5px] font-medium ${
                    activeIncident.evidenceCollected
                      ? 'border-[#6EE7B7] bg-[#ECFDF5] text-[#065F46]'
                      : 'border-[#0E5A6D] bg-white text-[#0E5A6D]'
                  }`}
                >
                  {activeIncident.evidenceCollected ? 'Collected ✓' : 'Collect evidence'}
                </button>
              </div>

              <div className="rounded-[5px] border border-[#E5E7EB] bg-[#F9FAFB] p-2.5 text-[12px] space-y-2">
                <div className="font-medium text-[#111827]">Step 4: Manufacturer stability input</div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'STABLE_WITHIN_BUDGET', label: 'Within budget' },
                      { id: 'EXCEEDED_STABILITY_BUDGET', label: 'Exceeded budget' },
                      { id: 'NO_DATA', label: 'No data' },
                    ] as Array<{ id: ManufacturerStabilityInput; label: string }>
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setManufacturerStabilityInput(activeIncident.id, opt.id)}
                      className={`rounded-[4px] border px-2 py-1 text-[11.5px] font-medium ${
                        activeIncident.manufacturerStabilityInput === opt.id
                          ? 'border-[#0E5A6D] bg-[#0E5A6D] text-white'
                          : 'border-[#D1D5DB] bg-white text-[#374151]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <label className="block text-[12px] font-medium text-[#374151]">
                QA assessment rationale
                <textarea
                  rows={2}
                  value={qaNotes}
                  onChange={(e) => setQaNotes(e.target.value)}
                  className="mt-1 w-full rounded-[5px] border border-[#D1D5DB] bg-[#F9FAFB] p-2 text-[12px] text-[#111827]"
                />
              </label>

              {activeActorRole !== 'QA_LEAD' && (
                <div className="rounded-[5px] border border-[#FCD34D] bg-[#FFFBEB] p-2.5 text-[12px] text-[#92400E]">
                  Operations and Commercial roles cannot release held stock. Switch to QA Lead above to authorise disposition.
                </div>
              )}

              {qaFeedback && (
                <div className="rounded-[5px] border border-[#E5E7EB] bg-[#F9FAFB] p-2.5 text-[12px] text-[#111827]">
                  {qaFeedback}
                </div>
              )}

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  disabled={activeIncident.finalDisposition === 'RELEASE_CONDITIONAL' || activeIncident.finalDisposition === 'QUARANTINE_REJECT'}
                  onClick={() => handleQaDecision('RELEASE_CONDITIONAL')}
                  className="rounded-[5px] bg-[#047857] px-2 py-2 text-[12px] font-medium text-white hover:bg-[#065F46] disabled:opacity-40"
                >
                  Release
                </button>
                <button
                  type="button"
                  disabled={activeIncident.finalDisposition === 'RELEASE_CONDITIONAL' || activeIncident.finalDisposition === 'QUARANTINE_REJECT'}
                  onClick={() => handleQaDecision('CONTINUED_HOLD')}
                  className="rounded-[5px] bg-[#D97706] px-2 py-2 text-[12px] font-medium text-white hover:bg-[#B45309] disabled:opacity-40"
                >
                  Continued hold
                </button>
                <button
                  type="button"
                  disabled={activeIncident.finalDisposition === 'RELEASE_CONDITIONAL' || activeIncident.finalDisposition === 'QUARANTINE_REJECT'}
                  onClick={() => handleQaDecision('QUARANTINE_REJECT')}
                  className="rounded-[5px] bg-[#DC2626] px-2 py-2 text-[12px] font-medium text-white hover:bg-[#B91C1C] disabled:opacity-40"
                >
                  Reject batch
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
