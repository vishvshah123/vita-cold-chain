import React from 'react';
import { DEMO_SHIPMENT_ID } from '../../config/scenarios';
import { evaluatePackoutProtection, PACKOUT_LIBRARY } from '../../engines/payloadProtection';
import { useVitaStore } from '../../store/useVitaStore';
import { ProvenanceBadge } from '../shared/ProvenanceBadge';
import { ColdChainTwin3D } from '../twin/ColdChainTwin3D';

export const DigitalTwinModule: React.FC = () => {
  const shipments = useVitaStore((s) => s.shipments);
  const selectedShipmentId = useVitaStore((s) => s.selectedShipmentId);
  const twinCameraPreset = useVitaStore((s) => s.twinCameraPreset);
  const twinCutawayEnabled = useVitaStore((s) => s.twinCutawayEnabled);
  const isPaused = useVitaStore((s) => s.isPaused);
  const faultInjected = useVitaStore((s) => s.faultInjected);
  const receivingBay = useVitaStore((s) => s.receivingBay);
  const receivingRules = useVitaStore((s) => s.receivingRules);

  const setTwinCameraPreset = useVitaStore((s) => s.setTwinCameraPreset);
  const setTwinCutawayEnabled = useVitaStore((s) => s.setTwinCutawayEnabled);
  const toggleCargoDoor = useVitaStore((s) => s.toggleCargoDoor);
  const injectRefrigerationFault = useVitaStore((s) => s.injectRefrigerationFault);
  const triggerHospitalReceivingWait = useVitaStore((s) => s.triggerHospitalReceivingWait);
  const activateContingencyTransfer = useVitaStore((s) => s.activateContingencyTransfer);

  const ship =
    shipments.find((s) => s.id === selectedShipmentId) ??
    shipments.find((s) => s.id === DEMO_SHIPMENT_ID) ??
    shipments[0];

  const packout = PACKOUT_LIBRARY.find((p) => p.id === ship.packoutId) ?? PACKOUT_LIBRARY[0];
  const packEval = evaluatePackoutProtection(
    packout,
    ship.packoutConsumedHours,
    ship.ambientTempC,
    ship.payloadTempC,
    receivingRules
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[6px] border border-[#E5E7EB] bg-white px-5 py-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-[14px] font-semibold text-[#111827]">
              Cold Chain Digital Twin — <span className="font-mono">{ship.id}</span>
            </h2>
            <ProvenanceBadge provenance="SIMULATED" customLabel="Illustrative 3D cutaway" />
          </div>
          <p className="text-[12px] text-[#6B7280]">
            Inspect the refrigerated truck, VIP insulated shipper, conditioned PCM coolant packs, vaccine payload, and independent payload logger.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setTwinCutawayEnabled(!twinCutawayEnabled)}
            className={`rounded-[5px] border px-3 py-1.5 text-[12px] font-medium ${
              twinCutawayEnabled
                ? 'border-[#0E5A6D] bg-[#0E5A6D] text-white'
                : 'border-[#D1D5DB] bg-white text-[#111827]'
            }`}
          >
            Cutaway: {twinCutawayEnabled ? 'On' : 'Off'}
          </button>
          <button
            type="button"
            onClick={() => toggleCargoDoor(ship.id)}
            className="rounded-[5px] border border-[#D1D5DB] bg-white px-3 py-1.5 text-[12px] font-medium text-[#111827] hover:bg-[#F9FAFB]"
          >
            Doors: {ship.doorStatus === 'OPEN' ? 'Open' : 'Closed'}
          </button>
          {ship.isDemoPrimary && !faultInjected && (
            <button
              type="button"
              onClick={injectRefrigerationFault}
              className="rounded-[5px] border border-[#FCD34D] bg-[#FFFBEB] px-3 py-1.5 text-[12px] font-medium text-[#92400E]"
            >
              Trigger reefer fault
            </button>
          )}
          {ship.isDemoPrimary && !receivingBay.arrivedAtBay && (
            <button
              type="button"
              onClick={triggerHospitalReceivingWait}
              className="rounded-[5px] border border-[#D1D5DB] bg-white px-3 py-1.5 text-[12px] font-medium text-[#111827] hover:bg-[#F9FAFB]"
            >
              Simulate hospital bay wait
            </button>
          )}
          {ship.isDemoPrimary && ship.refrigerationStatus === 'FAULT' && (
            <button
              type="button"
              onClick={activateContingencyTransfer}
              className="rounded-[5px] bg-[#0E5A6D] px-3 py-1.5 text-[12px] font-medium text-white"
            >
              Restore via contingency
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-9 h-[520px] rounded-[6px] overflow-hidden border border-[#282D35] bg-[#111317]">
          <ColdChainTwin3D
            cargoTempC={ship.cargoTempC}
            payloadTempC={ship.payloadTempC}
            ambientTempC={ship.ambientTempC}
            refrigerationStatus={ship.refrigerationStatus}
            doorStatus={ship.doorStatus}
            cameraPreset={twinCameraPreset}
            cutawayEnabled={twinCutawayEnabled}
            isPaused={isPaused}
            batchId={ship.batchId}
            shipmentId={ship.id}
            waitingAtBay={receivingBay.arrivedAtBay && !receivingBay.personnelAvailable}
            onSelectCameraPreset={setTwinCameraPreset}
          />
        </div>

        <div className="lg:col-span-3 flex flex-col gap-4">
          <div className="rounded-[6px] border border-[#E5E7EB] bg-white p-4">
            <div className="text-[12px] font-medium text-[#6B7280]">Dual-probe telemetry</div>
            <div className="mt-2.5 space-y-2 text-[12px]">
              <div className="flex items-center justify-between rounded-[4px] border border-[#0E5A6D]/35 bg-[#0E5A6D]/5 px-3 py-2">
                <span className="font-medium text-[#0E5A6D]">Payload core</span>
                <span
                  className={`font-mono font-semibold tabular-nums ${
                    ship.payloadTempC > 8.0
                      ? 'text-[#DC2626]'
                      : ship.payloadTempC >= 7.0
                      ? 'text-[#D97706]'
                      : 'text-[#047857]'
                  }`}
                >
                  +{ship.payloadTempC.toFixed(1)}°C
                </span>
              </div>
              {[
                { id: 'T-01 Evaporator', val: ship.cargoTempC - 0.2 },
                { id: 'T-02 Mid-bay air', val: ship.cargoTempC },
                { id: 'T-03 Rear door', val: ship.cargoTempC + (ship.doorStatus === 'OPEN' ? 0.9 : 0.25) },
              ].map((probe) => {
                const alert = probe.val > 8.0;
                const warn = !alert && probe.val >= 7.0;
                return (
                  <div
                    key={probe.id}
                    className="flex items-center justify-between rounded-[4px] border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-2"
                  >
                    <span className="text-[#374151]">{probe.id}</span>
                    <span
                      className={`font-mono font-semibold tabular-nums ${
                        alert ? 'text-[#DC2626]' : warn ? 'text-[#D97706]' : 'text-[#0E5A6D]'
                      }`}
                    >
                      +{probe.val.toFixed(1)}°C
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-[6px] border border-[#E5E7EB] bg-white p-4 space-y-2 text-[12px]">
            <div className="text-[12px] font-medium text-[#6B7280]">Pack-out &amp; subsystem state</div>
            <div className="flex justify-between py-1.5 border-b border-[#E5E7EB]">
              <span className="text-[#6B7280]">Shipper class</span>
              <span className="font-mono font-medium">{packout.id}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-[#E5E7EB]">
              <span className="text-[#6B7280]">Remaining window</span>
              <span className="font-mono tabular-nums">
                {packEval.remainingHours.toFixed(1)}h ({packEval.consumedPct}%)
              </span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-[#E5E7EB]">
              <span className="text-[#6B7280]">Compressor</span>
              <span className="font-medium">{ship.refrigerationStatus}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-[#E5E7EB]">
              <span className="text-[#6B7280]">Ambient outside</span>
              <span className="font-mono tabular-nums">+{ship.ambientTempC.toFixed(1)}°C</span>
            </div>
            <div className="flex justify-between py-1.5">
              <span className="text-[#6B7280]">Bay wait timer</span>
              <span className="font-mono tabular-nums">
                {receivingBay.arrivedAtBay ? `${receivingBay.waitMinutesElapsed.toFixed(0)} min` : 'In transit'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
