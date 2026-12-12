import React, { useState } from 'react';
import type { PartnerScorecard } from '../../config/types';
import { evaluatePartnerQualification } from '../../engines/qualityRules';
import { useVitaStore } from '../../store/useVitaStore';
import { ProvenanceBadge } from '../shared/ProvenanceBadge';

const CRITERIA_LABELS: Array<{ key: keyof PartnerScorecard['criteria']; label: string }> = [
  { key: 'temperatureMonitoring', label: 'Temperature monitoring' },
  { key: 'calibration', label: 'Sensor calibration' },
  { key: 'vehicleQualification', label: 'Vehicle qualification (DQ/OQ)' },
  { key: 'documentation', label: 'GDP documentation' },
  { key: 'staffCompetency', label: 'Driver & staff competency' },
  { key: 'contingencyReadiness', label: 'Contingency readiness' },
  { key: 'historicalService', label: 'Historical service SLA' },
  { key: 'auditCompliance', label: 'Audit & CAPA compliance' },
];

export const PartnerQualificationModule: React.FC = () => {
  const partners = useVitaStore((s) => s.partners);
  const updatePartnerCriterion = useVitaStore((s) => s.updatePartnerCriterion);
  const setPartnerCriticalFailure = useVitaStore((s) => s.setPartnerCriticalFailure);

  const [selectedPartnerId, setSelectedPartnerId] = useState(partners[1]?.id ?? partners[0].id);
  const selected = partners.find((p) => p.id === selectedPartnerId) ?? partners[0];
  const evalResult = evaluatePartnerQualification(selected);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[6px] border border-[#E5E7EB] bg-white px-5 py-3">
        <div className="flex items-center gap-2.5">
          <h2 className="text-[14px] font-semibold text-[#111827]">3PL &amp; Fleet Partner Qualification Scorecard</h2>
          <ProvenanceBadge provenance="SIMULATED" customLabel="Fictional partners" />
        </div>
        <span className="text-[12px] font-medium text-[#DC2626]">
          Critical quality failures block approval regardless of aggregate score.
        </span>
      </div>

      <div className="rounded-[6px] border border-[#E5E7EB] bg-white overflow-x-auto">
        <table className="w-full text-left text-[12.5px]">
          <thead className="border-b border-[#E5E7EB] bg-[#F9FAFB] text-[11.5px] font-medium text-[#6B7280]">
            <tr>
              <th className="px-5 py-2.5">Partner (fictional)</th>
              <th className="px-4 py-2.5">Corridor</th>
              <th className="px-4 py-2.5 text-right">Reefer units</th>
              <th className="px-4 py-2.5 text-right">Aggregate score</th>
              <th className="px-4 py-2.5 text-right">Excursion rate</th>
              <th className="px-5 py-2.5">Qualification status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB]">
            {partners.map((p) => {
              const ev = evaluatePartnerQualification(p);
              const isSel = p.id === selected.id;
              return (
                <tr
                  key={p.id}
                  onClick={() => setSelectedPartnerId(p.id)}
                  className={`cursor-pointer hover:bg-[#F9FAFB] ${isSel ? 'bg-[#0E5A6D]/5' : ''}`}
                >
                  <td className="px-5 py-3 font-medium text-[#111827]">{p.name}</td>
                  <td className="px-4 py-3 text-[#4B5563]">{p.region}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{p.fleetCount}</td>
                  <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums">
                    {ev.aggregateScore.toFixed(1)} / 100
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">{p.excursionRatePct.toFixed(1)}%</td>
                  <td className="px-5 py-3 text-[12px] font-semibold">
                    <span
                      className={
                        ev.computedStatus === 'BLOCKED_CRITICAL_FAILURE'
                          ? 'text-[#DC2626]'
                          : ev.computedStatus === 'CONDITIONAL'
                          ? 'text-[#D97706]'
                          : 'text-[#047857]'
                      }
                    >
                      {ev.computedStatus}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-8 rounded-[6px] border border-[#E5E7EB] bg-white p-5">
          <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-2.5">
            <span className="text-[14px] font-semibold text-[#111827]">{selected.name} — 8-Point Audit Matrix</span>
            <span className="font-mono text-[13px] font-semibold tabular-nums">
              Aggregate: {evalResult.aggregateScore.toFixed(1)}%
            </span>
          </div>

          <div className="mt-3.5 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {CRITERIA_LABELS.map(({ key, label }) => {
              const val = selected.criteria[key];
              return (
                <div key={key} className="rounded-[5px] border border-[#E5E7EB] bg-[#F9FAFB] p-3">
                  <div className="flex items-center justify-between text-[12.5px]">
                    <span className="font-medium text-[#111827]">{label}</span>
                    <span className="font-mono font-semibold tabular-nums">{val}%</span>
                  </div>
                  <input
                    type="range"
                    min={30}
                    max={100}
                    value={val}
                    onChange={(e) => updatePartnerCriterion(selected.id, key, Number(e.target.value))}
                    className="mt-2 w-full accent-[#0E5A6D]"
                  />
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-4 rounded-[6px] border border-[#E5E7EB] bg-white p-5 flex flex-col justify-between space-y-4">
          <div>
            <div className="text-[12px] font-medium text-[#6B7280]">Quality gate determination</div>
            <div
              className={`mt-2 rounded-[5px] border p-3 ${
                evalResult.computedStatus === 'BLOCKED_CRITICAL_FAILURE'
                  ? 'border-[#FCA5A5] bg-[#FEF2F2] text-[#991B1B]'
                  : evalResult.computedStatus === 'CONDITIONAL'
                  ? 'border-[#FCD34D] bg-[#FFFBEB] text-[#92400E]'
                  : 'border-[#6EE7B7] bg-[#ECFDF5] text-[#065F46]'
              }`}
            >
              <div className="text-[12.5px] font-semibold">{evalResult.computedStatus}</div>
              <p className="mt-1 text-[12px]">
                {evalResult.blockingReason ??
                  'Meets minimum ≥88% aggregate and all mandatory cold-chain calibration gates.'}
              </p>
            </div>

            <div className="mt-4">
              <div className="text-[12px] font-medium text-[#374151]">Critical quality failure override test</div>
              <p className="mt-1 text-[12px] text-[#6B7280]">
                Injecting a critical calibration failure blocks partner approval even if the aggregate score exceeds 88%.
              </p>
              <button
                type="button"
                onClick={() =>
                  setPartnerCriticalFailure(
                    selected.id,
                    selected.criticalQualityFailure
                      ? null
                      : 'Expired NIST-traceable probe calibration certificates (>14 months overdue)'
                  )
                }
                className={`mt-2.5 w-full rounded-[5px] border px-3 py-2 text-[12px] font-medium ${
                  selected.criticalQualityFailure
                    ? 'border-[#6EE7B7] bg-[#ECFDF5] text-[#065F46]'
                    : 'border-[#FCA5A5] bg-[#FEF2F2] text-[#991B1B]'
                }`}
              >
                {selected.criticalQualityFailure
                  ? 'Clear critical quality failure'
                  : 'Simulate critical calibration failure'}
              </button>
            </div>
          </div>

          <div className="border-t border-[#E5E7EB] pt-2.5 text-[11.5px] text-[#6B7280]">
            All partners shown are clearly labelled fictional entities for hybrid spoke testing.
          </div>
        </div>
      </div>
    </div>
  );
};
