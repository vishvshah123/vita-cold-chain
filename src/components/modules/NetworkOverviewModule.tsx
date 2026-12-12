import React, { useState } from 'react';
import {
  CASE_FINANCIALS,
  CASE_OPERATIONS,
  CASE_ZONES,
} from '../../config/caseData';
import { useVitaStore } from '../../store/useVitaStore';
import { MaharashtraNetworkMap } from '../network/MaharashtraNetworkMap';
import { ProvenanceBadge } from '../shared/ProvenanceBadge';

export const NetworkOverviewModule: React.FC = () => {
  const shipments = useVitaStore((s) => s.shipments);
  const selectedShipmentId = useVitaStore((s) => s.selectedShipmentId);
  const selectedZoneId = useVitaStore((s) => s.selectedZoneId);
  const contingencyActivated = useVitaStore((s) => s.contingencyActivated);
  const setSelectedShipmentId = useVitaStore((s) => s.setSelectedShipmentId);
  const setSelectedZoneId = useVitaStore((s) => s.setSelectedZoneId);
  const setActiveModule = useVitaStore((s) => s.setActiveModule);

  const [showExpansionOverlay, setShowExpansionOverlay] = useState(true);

  const selectedZone = CASE_ZONES.find((z) => z.id === selectedZoneId) ?? CASE_ZONES[2];
  const selectedShipment = shipments.find((s) => s.id === selectedShipmentId) ?? shipments[0];

  return (
    <div className="space-y-5">
      {/* Unified Baseline KPI Strip */}
      <div className="rounded-[6px] border border-[#E5E7EB] bg-white">
        <div className="grid grid-cols-2 divide-y divide-[#E5E7EB] lg:grid-cols-6 lg:divide-y-0 lg:divide-x">
          <div className="px-4 py-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-medium text-[#6B7280]">Annual revenue</span>
              <ProvenanceBadge provenance="CASE_DATA" />
            </div>
            <div className="mt-1 text-[20px] font-semibold tracking-tight tabular-nums text-[#111827]">
              ₹{CASE_FINANCIALS.annualRevenueCrore.toFixed(2)} Cr
            </div>
            <div className="mt-0.5 text-[11.5px] text-[#6B7280]">
              OpEx ₹{CASE_FINANCIALS.annualOpexCrore.toFixed(2)} Cr · Profit ₹{CASE_FINANCIALS.annualOperatingProfitCrore.toFixed(2)} Cr
            </div>
          </div>

          <div className="px-4 py-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-medium text-[#6B7280]">Annual volume</span>
              <ProvenanceBadge provenance="CASE_DATA" />
            </div>
            <div className="mt-1 text-[20px] font-semibold tracking-tight tabular-nums text-[#111827]">
              {CASE_OPERATIONS.annualVolumeLakhDoses.toFixed(1)}L doses
            </div>
            <div className="mt-0.5 text-[11.5px] text-[#6B7280]">
              {CASE_OPERATIONS.annualShipments.toLocaleString()} annual shipments
            </div>
          </div>

          <div className="px-4 py-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-medium text-[#6B7280]">Peak utilisation</span>
              <ProvenanceBadge provenance="DERIVED" />
            </div>
            <div className="mt-1 text-[20px] font-semibold tracking-tight tabular-nums text-[#B45309]">
              {CASE_OPERATIONS.derivedPeakUtilizationPct.toFixed(1)}%
            </div>
            <div className="mt-0.5 text-[11.5px] text-[#6B7280]">12.0L / 12.5L peak capacity</div>
          </div>

          <div className="px-4 py-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-medium text-[#6B7280]">Demand / peak gap</span>
              <ProvenanceBadge provenance="DERIVED" />
            </div>
            <div className="mt-1 text-[20px] font-semibold tracking-tight tabular-nums text-[#0E5A6D]">
              +{CASE_OPERATIONS.potentialAdditionalDemandLakhDoses.toFixed(1)}L / {CASE_OPERATIONS.derivedPeakCapacityGapLakhDoses.toFixed(1)}L
            </div>
            <div className="mt-0.5 text-[11.5px] text-[#6B7280]">+33.3% growth vs. peak ceiling</div>
          </div>

          <div className="px-4 py-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-medium text-[#6B7280]">Excursion rate</span>
              <ProvenanceBadge provenance="CASE_DATA" />
            </div>
            <div className="mt-1 text-[20px] font-semibold tracking-tight tabular-nums text-[#DC2626]">
              {CASE_OPERATIONS.existingExcursionRatePct.toFixed(1)}%
            </div>
            <div className="mt-0.5 text-[11.5px] text-[#6B7280]">
              {CASE_OPERATIONS.recordedExcursionShipments} excursions per year
            </div>
          </div>

          <div className="px-4 py-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-medium text-[#6B7280]">CapEx ceiling</span>
              <ProvenanceBadge provenance="CASE_DATA" />
            </div>
            <div className="mt-1 text-[20px] font-semibold tracking-tight tabular-nums text-[#111827]">
              ₹{CASE_FINANCIALS.strategicInvestmentCeilingCrore.toFixed(1)} Cr
            </div>
            <div className="mt-0.5 text-[11.5px] text-[#6B7280]">
              Cost of capital {CASE_FINANCIALS.costOfCapitalPct}%
            </div>
          </div>
        </div>
      </div>

      {/* Main Split: Geographic Network + Zone & Shipment Inspector */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-8 flex flex-col rounded-[6px] border border-[#E5E7EB] bg-white">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E7EB] px-5 py-3">
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-[14px] font-semibold text-[#111827]">
                  Maharashtra Cold-Chain Distribution Network
                </h2>
                <ProvenanceBadge provenance="SIMULATED" customLabel="Live simulation overlay" />
              </div>
              <p className="text-[12px] text-[#6B7280]">
                Select any zone or active vehicle to inspect baseline capacity and simulated payload telemetry.
              </p>
            </div>
            <label className="flex items-center gap-2 text-[12px] font-medium text-[#374151] cursor-pointer">
              <input
                type="checkbox"
                checked={showExpansionOverlay}
                onChange={(e) => setShowExpansionOverlay(e.target.checked)}
                className="accent-[#0E5A6D]"
              />
              Show +4.0L demand shift
            </label>
          </div>
          <div className="h-[440px] p-3.5">
            <MaharashtraNetworkMap
              shipments={shipments}
              selectedShipmentId={selectedShipmentId}
              selectedZoneId={selectedZoneId}
              onSelectShipment={(id) => setSelectedShipmentId(id)}
              onSelectZone={(z) => setSelectedZoneId(z)}
              showDemandExpansion={showExpansionOverlay}
              highlightVidarbha={showExpansionOverlay}
              contingencyActive={contingencyActivated}
            />
          </div>
        </div>

        <div className="lg:col-span-4 flex flex-col gap-5">
          {/* Selected Zone Detail */}
          <div className="rounded-[6px] border border-[#E5E7EB] bg-white p-5">
            <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-2.5">
              <span className="text-[12px] font-medium text-[#6B7280]">Zone capacity profile</span>
              <ProvenanceBadge provenance="CASE_DATA" />
            </div>
            <div className="mt-3">
              <div className="text-[15px] font-semibold text-[#111827]">{selectedZone.name}</div>
              <div className="text-[12px] text-[#6B7280]">{selectedZone.corridorLabel}</div>

              <div className="mt-3.5 grid grid-cols-3 divide-x divide-[#E5E7EB] rounded-[5px] border border-[#E5E7EB] bg-[#F9FAFB] py-2.5 text-center">
                <div>
                  <div className="text-[11px] text-[#6B7280]">Existing</div>
                  <div className="text-[14px] font-semibold tabular-nums">{selectedZone.existingDosesLakh.toFixed(1)}L</div>
                </div>
                <div>
                  <div className="text-[11px] text-[#6B7280]">Additional</div>
                  <div className="text-[14px] font-semibold tabular-nums text-[#0E5A6D]">
                    +{selectedZone.additionalDosesLakh.toFixed(1)}L
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[#6B7280]">Growth share</div>
                  <div className="text-[14px] font-semibold tabular-nums">{selectedZone.shareOfAdditionalPct}%</div>
                </div>
              </div>

              <p className="mt-3 text-[12.5px] leading-relaxed text-[#374151]">{selectedZone.existingServiceNote}</p>
              <p className="mt-1.5 text-[12.5px] leading-relaxed font-medium text-[#0E5A6D]">
                {selectedZone.hubStrategyNote}
              </p>
              <p className="mt-2.5 border-t border-[#E5E7EB] pt-2.5 text-[11.5px] text-[#6B7280]">
                Zone-level rupee distribution cost is unreconciled in the case brief; blended baseline ₹140/dose is used in the Capital-Gate Simulator.
              </p>
            </div>
          </div>

          {/* Selected Shipment Quick Telemetry */}
          <div className="rounded-[6px] border border-[#E5E7EB] bg-white p-5">
            <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-2.5">
              <span className="text-[12px] font-medium text-[#6B7280]">Selected active shipment</span>
              <ProvenanceBadge provenance="SIMULATED" />
            </div>
            <div className="mt-3 space-y-2.5">
              <div className="flex items-baseline justify-between">
                <span className="font-mono text-[14px] font-semibold text-[#111827]">{selectedShipment.id}</span>
                <span
                  className={`font-mono text-[14px] font-semibold tabular-nums ${
                    selectedShipment.payloadTempC > 8.0
                      ? 'text-[#DC2626]'
                      : selectedShipment.payloadTempC >= 7.0
                      ? 'text-[#D97706]'
                      : 'text-[#0E5A6D]'
                  }`}
                >
                  +{selectedShipment.payloadTempC.toFixed(1)}°C
                </span>
              </div>
              <div className="text-[12.5px] text-[#4B5563]">{selectedShipment.routeLabel}</div>
              <div className="grid grid-cols-2 gap-y-1.5 gap-x-3 text-[12px] pt-1">
                <div>
                  <span className="text-[#6B7280]">Batch:</span>{' '}
                  <span className="font-mono">{selectedShipment.batchId}</span>
                </div>
                <div>
                  <span className="text-[#6B7280]">Cargo:</span>{' '}
                  <span className="tabular-nums font-medium">{selectedShipment.doses.toLocaleString()} doses</span>
                </div>
                <div>
                  <span className="text-[#6B7280]">Compartment:</span>{' '}
                  <span className="font-mono tabular-nums">+{selectedShipment.cargoTempC.toFixed(1)}°C</span>
                </div>
                <div>
                  <span className="text-[#6B7280]">Reefer:</span>{' '}
                  <span className="font-medium">{selectedShipment.refrigerationStatus}</span>
                </div>
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveModule('shipments')}
                  className="flex-1 rounded-[5px] border border-[#D1D5DB] bg-white px-3 py-1.5 text-[12.5px] font-medium text-[#111827] hover:bg-[#F9FAFB]"
                >
                  Inspect Telemetry
                </button>
                <button
                  type="button"
                  onClick={() => setActiveModule('twin')}
                  className="flex-1 rounded-[5px] bg-[#0E5A6D] px-3 py-1.5 text-[12.5px] font-medium text-white hover:bg-[#0A4655]"
                >
                  Open 3D Twin
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Zone Demand Table */}
      <div className="rounded-[6px] border border-[#E5E7EB] bg-white overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#E5E7EB] px-5 py-3">
          <h3 className="text-[13.5px] font-semibold text-[#111827]">
            Geographic Demand &amp; Capacity Allocation
          </h3>
          <ProvenanceBadge provenance="CASE_DATA" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[12.5px]">
            <thead className="border-b border-[#E5E7EB] bg-[#F9FAFB] text-[11.5px] font-medium text-[#6B7280]">
              <tr>
                <th className="px-5 py-2.5">Operating zone</th>
                <th className="px-4 py-2.5 text-right">Existing doses</th>
                <th className="px-4 py-2.5 text-right">Potential additional</th>
                <th className="px-4 py-2.5 text-right">Total forecast</th>
                <th className="px-4 py-2.5 text-right">Growth share</th>
                <th className="px-5 py-2.5">Strategic implication</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {CASE_ZONES.map((z) => (
                <tr
                  key={z.id}
                  onClick={() => setSelectedZoneId(z.id)}
                  className={`cursor-pointer hover:bg-[#F9FAFB] ${selectedZone.id === z.id ? 'bg-[#0E5A6D]/5' : ''}`}
                >
                  <td className="px-5 py-3 font-medium text-[#111827]">{z.name}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{z.existingDosesLakh.toFixed(2)} L</td>
                  <td className="px-4 py-3 text-right tabular-nums font-medium text-[#0E5A6D]">
                    +{z.additionalDosesLakh.toFixed(2)} L
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {(z.existingDosesLakh + z.additionalDosesLakh).toFixed(2)} L
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">{z.shareOfAdditionalPct.toFixed(0)}%</td>
                  <td className="px-5 py-3 text-[#4B5563]">{z.hubStrategyNote}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
