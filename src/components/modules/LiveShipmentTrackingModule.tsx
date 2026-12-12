import React from 'react';
import { evaluatePackoutProtection, PACKOUT_LIBRARY } from '../../engines/payloadProtection';
import { evaluatePartnerQualification } from '../../engines/qualityRules';
import { getPredictedBreachMinutes } from '../../engines/simulationEngine';
import { useVitaStore } from '../../store/useVitaStore';
import { ProvenanceBadge } from '../shared/ProvenanceBadge';
import { TempTrendChart } from '../shared/TempTrendChart';

export const LiveShipmentTrackingModule: React.FC = () => {
  const shipments = useVitaStore((s) => s.shipments);
  const partners = useVitaStore((s) => s.partners);
  const selectedShipmentId = useVitaStore((s) => s.selectedShipmentId);
  const setSelectedShipmentId = useVitaStore((s) => s.setSelectedShipmentId);
  const faultInjected = useVitaStore((s) => s.faultInjected);
  const receivingBay = useVitaStore((s) => s.receivingBay);
  const receivingRules = useVitaStore((s) => s.receivingRules);

  const injectRefrigerationFault = useVitaStore((s) => s.injectRefrigerationFault);
  const triggerHospitalReceivingWait = useVitaStore((s) => s.triggerHospitalReceivingWait);
  const resolveHospitalReceivingPersonnel = useVitaStore((s) => s.resolveHospitalReceivingPersonnel);
  const selectShipmentPackout = useVitaStore((s) => s.selectShipmentPackout);
  const assignPartnerToShipment = useVitaStore((s) => s.assignPartnerToShipment);
  const toggleCargoDoor = useVitaStore((s) => s.toggleCargoDoor);
  const setActiveModule = useVitaStore((s) => s.setActiveModule);

  const selected = shipments.find((s) => s.id === selectedShipmentId) ?? shipments[0];
  const breachEta = getPredictedBreachMinutes(
    selected.cargoTempC,
    selected.refrigerationStatus,
    selected.doorStatus
  );

  const activePackout =
    PACKOUT_LIBRARY.find((p) => p.id === selected.packoutId) ?? PACKOUT_LIBRARY[0];
  const packEval = evaluatePackoutProtection(
    activePackout,
    selected.packoutConsumedHours,
    selected.ambientTempC,
    selected.payloadTempC,
    receivingRules
  );

  const assignedPartner = partners.find((p) => p.id === selected.partnerId);

  return (
    <div className="space-y-5">
      <div className="rounded-[6px] border border-[#E5E7EB] bg-white overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E7EB] px-5 py-3">
          <div className="flex items-center gap-2.5">
            <h2 className="text-[14px] font-semibold text-[#111827]">
              Live Fleet, Payload Protection &amp; Receiving Readiness
            </h2>
            <ProvenanceBadge provenance="SIMULATED" />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={faultInjected}
              onClick={injectRefrigerationFault}
              className={`rounded-[5px] border px-3 py-1.5 text-[12px] font-medium transition-colors ${
                faultInjected
                  ? 'border-[#E5E7EB] bg-[#F9FAFB] text-[#9CA3AF] cursor-not-allowed'
                  : 'border-[#FCD34D] bg-[#FFFBEB] text-[#92400E] hover:bg-[#FEF3C7]'
              }`}
            >
              {faultInjected ? 'Reefer fault active on VLL-DEMO-042' : 'Inject reefer fault'}
            </button>
            <button
              type="button"
              disabled={receivingBay.arrivedAtBay}
              onClick={triggerHospitalReceivingWait}
              className={`rounded-[5px] border px-3 py-1.5 text-[12px] font-medium transition-colors ${
                receivingBay.arrivedAtBay
                  ? 'border-[#E5E7EB] bg-[#F9FAFB] text-[#9CA3AF] cursor-not-allowed'
                  : 'border-[#D1D5DB] bg-white text-[#111827] hover:bg-[#F9FAFB]'
              }`}
            >
              {receivingBay.arrivedAtBay ? 'Waiting at hospital bay' : 'Simulate hospital bay delay'}
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-[12.5px]">
            <thead className="border-b border-[#E5E7EB] bg-[#F9FAFB] text-[11.5px] font-medium text-[#6B7280]">
              <tr>
                <th className="px-5 py-2.5">Shipment</th>
                <th className="px-4 py-2.5">3PL Partner (Rent wheels)</th>
                <th className="px-4 py-2.5">Pack-out</th>
                <th className="px-4 py-2.5 text-right">Compartment</th>
                <th className="px-4 py-2.5 text-right">Payload core</th>
                <th className="px-4 py-2.5">Reefer</th>
                <th className="px-5 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {shipments.map((s) => {
                const isSel = s.id === selected.id;
                const pName = partners.find((p) => p.id === s.partnerId)?.name ?? s.partnerId;
                return (
                  <tr
                    key={s.id}
                    onClick={() => setSelectedShipmentId(s.id)}
                    className={`cursor-pointer hover:bg-[#F9FAFB] ${isSel ? 'bg-[#0E5A6D]/5' : ''}`}
                  >
                    <td className="px-5 py-3 font-mono text-[12px] font-semibold text-[#111827]">
                      {s.id}
                      {s.isDemoPrimary && <span className="ml-1.5 font-sans text-[11px] font-normal text-[#0E5A6D]">Primary</span>}
                    </td>
                    <td className="px-4 py-3 text-[#374151]">{pName}</td>
                    <td className="px-4 py-3 font-mono text-[12px] text-[#6B7280]">{s.packoutId}</td>
                    <td
                      className={`px-4 py-3 text-right font-mono font-semibold tabular-nums ${
                        s.cargoTempC > 8 ? 'text-[#DC2626]' : s.cargoTempC >= 7 ? 'text-[#D97706]' : 'text-[#4B5563]'
                      }`}
                    >
                      +{s.cargoTempC.toFixed(1)}°C
                    </td>
                    <td
                      className={`px-4 py-3 text-right font-mono font-semibold tabular-nums ${
                        s.payloadTempC > 8 ? 'text-[#DC2626]' : s.payloadTempC >= 7 ? 'text-[#D97706]' : 'text-[#0E5A6D]'
                      }`}
                    >
                      +{s.payloadTempC.toFixed(1)}°C
                    </td>
                    <td className="px-4 py-3 text-[12px] text-[#374151]">{s.refrigerationStatus}</td>
                    <td className="px-5 py-3 text-[12px] font-medium text-[#111827]">{s.status}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-6 rounded-[6px] border border-[#E5E7EB] bg-white p-5 space-y-3.5">
          <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-2.5">
            <div>
              <h3 className="text-[14px] font-semibold text-[#111827]">
                Compartment vs. Payload Temperature — <span className="font-mono">{selected.id}</span>
              </h3>
              <p className="text-[12px] text-[#6B7280]">
                Ambient +{selected.ambientTempC.toFixed(1)}°C · {activePackout.name}
              </p>
            </div>
            <ProvenanceBadge provenance="SIMULATED" />
          </div>
          <TempTrendChart history={selected.telemetryHistory} height={185} />
          {breachEta !== null && breachEta > 0 && (
            <div className="rounded-[5px] border border-[#FCD34D] bg-[#FFFBEB] px-3 py-2 text-[12px] text-[#92400E]">
              Compartment air projected to cross +8.0°C in ~{breachEta} simulated operational min.
            </div>
          )}

          <div className="border-t border-[#E5E7EB] pt-3">
            <div className="flex items-center justify-between text-[12px]">
              <span className="font-medium text-[#374151]">
                Transport partner assignment (eligibility enforced)
              </span>
              <span className="font-mono text-[11.5px] text-[#0E5A6D]">{assignedPartner?.id}</span>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {partners.map((p) => {
                const ev = evaluatePartnerQualification(p);
                const active = p.id === selected.partnerId;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => assignPartnerToShipment(selected.id, p.id)}
                    className={`rounded-[4px] border px-2.5 py-1 text-[11.5px] font-medium ${
                      active
                        ? 'border-[#0E5A6D] bg-[#0E5A6D] text-white'
                        : !ev.eligibleToHaul
                        ? 'border-[#FCA5A5] bg-[#FEF2F2] text-[#991B1B]'
                        : 'border-[#D1D5DB] bg-[#F9FAFB] text-[#374151] hover:bg-[#F3F4F6]'
                    }`}
                  >
                    {p.id} {!ev.eligibleToHaul ? '(Blocked)' : ''}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() => toggleCargoDoor(selected.id)}
              className="rounded-[5px] border border-[#D1D5DB] bg-white px-3 py-1.5 text-[12.5px] font-medium text-[#111827] hover:bg-[#F9FAFB]"
            >
              {selected.doorStatus === 'CLOSED' ? 'Open cargo doors' : 'Close cargo doors'}
            </button>
            <button
              type="button"
              onClick={() => setActiveModule('twin')}
              className="rounded-[5px] bg-[#0E5A6D] px-3 py-1.5 text-[12.5px] font-medium text-white hover:bg-[#0A4655]"
            >
              Zoom inside shipper (3D)
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 space-y-5">
          <div className="rounded-[6px] border border-[#E5E7EB] bg-white p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-2.5">
              <span className="text-[13.5px] font-semibold text-[#111827]">Payload protection pack-out engine</span>
              <ProvenanceBadge provenance="ASSUMPTION" customLabel="Non-WHO PQS guarantee" />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {PACKOUT_LIBRARY.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => selectShipmentPackout(selected.id, p.id)}
                  className={`rounded-[4px] border px-2.5 py-1 text-[12px] font-medium ${
                    selected.packoutId === p.id
                      ? 'border-[#0E5A6D] bg-[#0E5A6D] text-white'
                      : 'border-[#D1D5DB] bg-[#F9FAFB] text-[#374151]'
                  }`}
                >
                  {p.id} ({p.qualificationDurationHours}h)
                </button>
              ))}
            </div>

            <dl className="grid grid-cols-2 gap-3 rounded-[5px] border border-[#E5E7EB] bg-[#F9FAFB] p-3 text-[12px]">
              <div>
                <dt className="text-[#6B7280]">Qualification duration</dt>
                <dd className="font-semibold text-[#111827]">{activePackout.qualificationDurationHours} hours</dd>
              </div>
              <div>
                <dt className="text-[#6B7280]">Remaining qualified window</dt>
                <dd className="font-semibold tabular-nums text-[#0E5A6D]">
                  {packEval.remainingHours.toFixed(1)}h ({packEval.consumedPct}% used)
                </dd>
              </div>
              <div>
                <dt className="text-[#6B7280]">Validated ambient profile</dt>
                <dd className="text-[#111827]">{activePackout.validatedAmbientProfile}</dd>
              </div>
              <div>
                <dt className="text-[#6B7280]">Conditioning &amp; logger</dt>
                <dd className="font-mono text-[11.5px] text-[#111827]">
                  {activePackout.conditioningTimestamp.slice(11, 16)}Z · {selected.loggerCalibrated ? 'Calibrated' : 'Due'}
                </dd>
              </div>
            </dl>

            {packEval.outsideValidatedAmbient && (
              <div className="rounded-[5px] border border-[#FCA5A5] bg-[#FEF2F2] p-2.5 text-[12px] text-[#991B1B]">
                Flag: Operating outside validated ambient profile ({selected.ambientTempC.toFixed(1)}°C vs {activePackout.validatedAmbientProfile}).
              </div>
            )}
            <p className="text-[11.5px] leading-relaxed text-[#6B7280]">
              WHO PQS cold-life hours are not treated as guaranteed +2°C to +8°C protection, and a qualified window is never extended merely because simulated temperature remains acceptable.
            </p>
          </div>

          <div className="rounded-[6px] border border-[#E5E7EB] bg-white p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-2.5">
              <span className="text-[13.5px] font-semibold text-[#111827]">Receiving-readiness decision rules</span>
              <span className="text-[11.5px] font-medium text-[#B45309]">Proposed thresholds (non-statutory)</span>
            </div>

            <div className="grid grid-cols-3 divide-x divide-[#E5E7EB] rounded-[5px] border border-[#E5E7EB] bg-[#F9FAFB] py-2.5 text-center text-[12px]">
              <div>
                <div className="text-[11px] text-[#6B7280]">Bay wait elapsed</div>
                <div className="font-mono font-semibold tabular-nums">{receivingBay.waitMinutesElapsed.toFixed(0)} min</div>
              </div>
              <div>
                <div className="text-[11px] text-[#6B7280]">30m / 60m escalations</div>
                <div className="font-semibold">
                  {receivingBay.driverDispatcherEscalated ? '30m ✓' : '—'} /{' '}
                  {receivingBay.customerAdminEscalated ? '60m ✓' : '—'}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#6B7280]">60% / 80% contingency</div>
                <div className="font-semibold">
                  {packEval.contingencyPlanningTriggered ? '60% ✓' : '—'} /{' '}
                  {packEval.contingencyActivationTriggered ? '80% ✓' : '—'}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5 text-[12px] text-[#4B5563]">
              <div>• {receivingRules.appointmentConfirmHoursBefore}h pre-delivery appointment check</div>
              <div>• {receivingRules.etaNotificationHoursBefore}h pre-arrival ETA notification</div>
              <div>• {receivingRules.driverDispatcherEscalationMin}m driver &amp; dispatcher escalation</div>
              <div>• {receivingRules.customerAdminEscalationMin}m customer admin escalation</div>
              <div>• {receivingRules.contingencyPlanningConsumedPct}% window contingency planning</div>
              <div>• {receivingRules.contingencyActivationConsumedPct}% or ≥{receivingRules.approachingTempLimitC}°C activation</div>
            </div>

            {receivingBay.arrivedAtBay && !receivingBay.personnelAvailable && (
              <button
                type="button"
                onClick={resolveHospitalReceivingPersonnel}
                className="w-full rounded-[5px] border border-[#6EE7B7] bg-[#ECFDF5] py-2 text-[12.5px] font-medium text-[#065F46] hover:bg-[#D1FAE5]"
              >
                Simulate hospital staff arrival &amp; signed handover
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
