import React, { useState } from 'react';
import { ASSUMPTIONS_REGISTER } from '../../config/assumptions';
import { CASE_FINANCIALS, CASE_STRATEGIC_ALTERNATIVES } from '../../config/caseData';
import type { FinancialScenarioMode, StrategicOptionId } from '../../config/types';
import {
  OFFICIAL_RESEARCH_SCHEMA,
  parseResearchJson,
  SCENARIO_S_RESEARCH_SCHEMA,
} from '../../engines/financialEngine';
import { useVitaStore } from '../../store/useVitaStore';
import { ProvenanceBadge } from '../shared/ProvenanceBadge';

export const InvestmentSimulatorModule: React.FC = () => {
  const inputs = useVitaStore((s) => s.investmentInputs);
  const outputs = useVitaStore((s) => s.investmentOutputs);
  const updateInputs = useVitaStore((s) => s.updateInvestmentInputs);
  const resetInputs = useVitaStore((s) => s.resetInvestmentInputs);

  const [showJsonImporter, setShowJsonImporter] = useState(false);
  const [jsonText, setJsonText] = useState(() => JSON.stringify(SCENARIO_S_RESEARCH_SCHEMA, null, 2));
  const [jsonError, setJsonError] = useState<string | null>(null);

  const handleModeSwitch = (mode: FinancialScenarioMode) => {
    if (mode === 'OFFICIAL') {
      updateInputs({
        scenarioMode: 'OFFICIAL',
        outsourcingPremiumPct: OFFICIAL_RESEARCH_SCHEMA.outsourcingPremiumPct,
        capexOverrideCrore: null,
      });
    } else if (mode === 'SCENARIO_S') {
      updateInputs({
        scenarioMode: 'SCENARIO_S',
        outsourcingPremiumPct: SCENARIO_S_RESEARCH_SCHEMA.outsourcingPremiumPct,
        capexOverrideCrore: null,
      });
    } else {
      setShowJsonImporter(true);
    }
  };

  const handleApplyJson = () => {
    const res = parseResearchJson(jsonText);
    if (!res.ok || !res.schema) {
      setJsonError(res.error ?? 'Failed to parse research JSON.');
      return;
    }
    setJsonError(null);
    updateInputs({
      scenarioMode: 'CUSTOM_RESEARCH_JSON',
      customResearchSchema: res.schema,
      outsourcingPremiumPct: res.schema.outsourcingPremiumPct,
      capexOverrideCrore: null,
    });
    setShowJsonImporter(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[6px] border border-[#E5E7EB] bg-white px-5 py-3">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-[14px] font-semibold text-[#111827]">
              Capital-Gate Simulator — Own the payload · Rent the wheels · Earn the infrastructure
            </h2>
            <ProvenanceBadge provenance="CASE_DATA" customLabel="Ceiling ₹10 Cr · CoC 13%" />
          </div>
          <p className="text-[12px] text-[#6B7280]">{outputs.activeSchemaLabel}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-[5px] border border-[#E5E7EB] overflow-hidden">
            <button
              type="button"
              onClick={() => handleModeSwitch('OFFICIAL')}
              className={`px-3 py-1.5 text-[12px] font-medium ${
                inputs.scenarioMode === 'OFFICIAL' ? 'bg-[#16191D] text-white' : 'bg-white text-[#374151]'
              }`}
            >
              Official case
            </button>
            <button
              type="button"
              onClick={() => handleModeSwitch('SCENARIO_S')}
              className={`border-l border-[#E5E7EB] px-3 py-1.5 text-[12px] font-medium ${
                inputs.scenarioMode === 'SCENARIO_S' ? 'bg-[#0E5A6D] text-white' : 'bg-white text-[#374151]'
              }`}
            >
              Scenario S
            </button>
            <button
              type="button"
              onClick={() => setShowJsonImporter(!showJsonImporter)}
              className={`border-l border-[#E5E7EB] px-3 py-1.5 text-[12px] font-medium ${
                inputs.scenarioMode === 'CUSTOM_RESEARCH_JSON'
                  ? 'bg-[#5B21B6] text-white'
                  : 'bg-[#F9FAFB] text-[#374151]'
              }`}
            >
              Research JSON
            </button>
          </div>
          <button
            type="button"
            onClick={resetInputs}
            className="rounded-[5px] border border-[#D1D5DB] bg-white px-3 py-1.5 text-[12px] font-medium text-[#111827] hover:bg-[#F9FAFB]"
          >
            Reset
          </button>
        </div>
      </div>

      {showJsonImporter && (
        <div className="rounded-[6px] border border-[#C4B5FD] bg-[#F5F3FF] p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[12.5px] font-semibold text-[#5B21B6]">
              Modular Research Financial JSON Adapter
            </span>
            <button
              type="button"
              onClick={() => setShowJsonImporter(false)}
              className="text-[12px] text-[#6B7280] underline"
            >
              Close
            </button>
          </div>
          <textarea
            rows={7}
            value={jsonText}
            onChange={(e) => setJsonText(e.target.value)}
            className="w-full rounded-[5px] border border-[#C4B5FD] bg-white p-2.5 font-mono text-[11.5px] text-[#111827]"
          />
          {jsonError && <div className="text-[12px] text-[#DC2626]">{jsonError}</div>}
          <button
            type="button"
            onClick={handleApplyJson}
            className="rounded-[5px] bg-[#5B21B6] px-4 py-1.5 text-[12px] font-medium text-white"
          >
            Validate &amp; apply research JSON
          </button>
        </div>
      )}

      {/* 4-Posture Infrastructure Decision Banner */}
      <div className="rounded-[6px] border border-[#E5E7EB] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-[12px] font-medium text-[#0E5A6D]">
              Dynamic infrastructure posture recommendation
            </span>
            <div className="mt-0.5 text-[16px] font-semibold text-[#111827]">{outputs.postureTitle}</div>
            <p className="mt-1 text-[12.5px] text-[#4B5563]">{outputs.recommendationRationale}</p>
          </div>
          <span className="rounded-[5px] border border-[#0E5A6D]/40 bg-[#0E5A6D]/8 px-3 py-1.5 text-[12px] font-semibold text-[#0E5A6D]">
            {outputs.recommendedPosture}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 border-t border-[#E5E7EB] pt-3.5 text-[12px] lg:grid-cols-3">
          <div>
            <div className="font-medium text-[#6B7280]">Underlying calculations</div>
            <ul className="mt-1.5 space-y-1 font-mono text-[11px] text-[#374151]">
              {outputs.underlyingCalculations.map((c) => (
                <li key={c}>• {c}</li>
              ))}
            </ul>
          </div>
          <div>
            <div className="font-medium text-[#6B7280]">Required commercial commitments</div>
            <ul className="mt-1.5 space-y-1 text-[#374151]">
              {outputs.requiredCommercialCommitments.map((c) => (
                <li key={c}>• {c}</li>
              ))}
            </ul>
          </div>
          <div>
            <div className="font-medium text-[#6B7280]">Required quality conditions</div>
            <ul className="mt-1.5 space-y-1 text-[#374151]">
              {outputs.requiredQualityConditions.map((c) => (
                <li key={c}>• {c}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Unified Output Summary Strip */}
      <div className="rounded-[6px] border border-[#E5E7EB] bg-white">
        <div className="grid grid-cols-2 divide-y divide-[#E5E7EB] lg:grid-cols-6 lg:divide-y-0 lg:divide-x">
          <div className="px-4 py-3.5">
            <div className="text-[11.5px] font-medium text-[#6B7280]">Expected volume</div>
            <div className="mt-1 text-[18px] font-semibold tabular-nums">{outputs.expectedTotalVolumeLakh.toFixed(2)}L doses</div>
            <div className="text-[11.5px] text-[#6B7280]">+{outputs.expectedAdditionalVolumeLakh.toFixed(2)}L incremental</div>
          </div>
          <div className="px-4 py-3.5">
            <div className="text-[11.5px] font-medium text-[#6B7280]">Incremental revenue</div>
            <div className="mt-1 text-[18px] font-semibold tabular-nums text-[#0E5A6D]">
              +₹{outputs.incrementalRevenueCrore.toFixed(2)} Cr
            </div>
            <div className="text-[11.5px] text-[#6B7280]">Total ₹{outputs.totalProjectedRevenueCrore.toFixed(2)} Cr</div>
          </div>
          <div className="px-4 py-3.5">
            <div className="text-[11.5px] font-medium text-[#6B7280]">CapEx commitment</div>
            <div
              className={`mt-1 text-[18px] font-semibold tabular-nums ${
                outputs.withinStrategicCeiling ? 'text-[#111827]' : 'text-[#DC2626]'
              }`}
            >
              ₹{outputs.activeCapexCrore.toFixed(2)} Cr
            </div>
            <div className="text-[11.5px] text-[#6B7280]">
              {outputs.withinStrategicCeiling
                ? `₹${outputs.ceilingRemainingCrore.toFixed(2)} Cr headroom`
                : 'Exceeds ₹10 Cr ceiling'}
            </div>
          </div>
          <div className="px-4 py-3.5">
            <div className="text-[11.5px] font-medium text-[#6B7280]">Peak utilisation</div>
            <div className="mt-1 text-[18px] font-semibold tabular-nums">{outputs.capacityUtilizationPct.toFixed(1)}%</div>
            <div className="text-[11.5px] text-[#6B7280]">Cap {outputs.effectivePeakCapacityLakh.toFixed(2)}L</div>
          </div>
          <div className="px-4 py-3.5">
            <div className="text-[11.5px] font-medium text-[#6B7280]">Capacity shortfall</div>
            <div
              className={`mt-1 text-[18px] font-semibold tabular-nums ${
                outputs.capacityShortfallLakh > 0.1 ? 'text-[#D97706]' : 'text-[#047857]'
              }`}
            >
              {outputs.capacityShortfallLakh.toFixed(2)}L doses
            </div>
            <div className="text-[11.5px] text-[#6B7280]">With {inputs.emergencyCapacityBufferPct}% reserve</div>
          </div>
          <div className="px-4 py-3.5">
            <div className="text-[11.5px] font-medium text-[#6B7280]">13% capital charge</div>
            <div className="mt-1 text-[18px] font-semibold tabular-nums text-[#111827]">
              ₹{outputs.annualizedCapitalChargeCrore.toFixed(2)} Cr/yr
            </div>
            <div className="text-[11.5px] text-[#6B7280]">Strategy: {outputs.recommendedStrategy}</div>
          </div>
        </div>
      </div>

      {/* Controls + Comparison + Stage Gates */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-5 rounded-[6px] border border-[#E5E7EB] bg-white p-5 space-y-3.5">
          <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-2.5">
            <span className="text-[13px] font-semibold text-[#111827]">Scenario assumptions &amp; controls</span>
            <ProvenanceBadge provenance="ASSUMPTION" />
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {CASE_STRATEGIC_ALTERNATIVES.map((alt) => (
              <button
                key={alt.id}
                type="button"
                onClick={() => updateInputs({ selectedOption: alt.id as StrategicOptionId, capexOverrideCrore: null })}
                className={`rounded-[4px] border px-2.5 py-1.5 text-[12px] font-medium capitalize ${
                  inputs.selectedOption === alt.id
                    ? 'border-[#0E5A6D] bg-[#0E5A6D] text-white'
                    : 'border-[#D1D5DB] bg-[#F9FAFB] text-[#374151]'
                }`}
              >
                {alt.id}
              </button>
            ))}
          </div>

          <div className="space-y-2.5 text-[12px]">
            {[
              {
                label: 'Demand realisation (% of additional)',
                val: `${inputs.demandRealizationPct}%`,
                min: 20,
                max: 125,
                step: 5,
                num: inputs.demandRealizationPct,
                onChange: (v: number) => updateInputs({ demandRealizationPct: v }),
              },
              {
                label: 'Manufacturer volume commitment floor',
                val: `${inputs.manufacturerCommitmentPct}%`,
                min: 20,
                max: 100,
                step: 5,
                num: inputs.manufacturerCommitmentPct,
                onChange: (v: number) => updateInputs({ manufacturerCommitmentPct: v }),
              },
              {
                label: 'Distribution revenue per dose',
                val: `₹${inputs.revenuePerDoseInr}`,
                min: 90,
                max: 240,
                step: 5,
                num: inputs.revenuePerDoseInr,
                onChange: (v: number) => updateInputs({ revenuePerDoseInr: v }),
              },
              {
                label: '3PL partner reliability',
                val: `${inputs.partnerReliabilityPct}%`,
                min: 70,
                max: 100,
                step: 1,
                num: inputs.partnerReliabilityPct,
                onChange: (v: number) => updateInputs({ partnerReliabilityPct: v }),
              },
              {
                label: 'Outsourcing cost premium',
                val: `${inputs.outsourcingPremiumPct}%`,
                min: 5,
                max: 40,
                step: 1,
                num: inputs.outsourcingPremiumPct,
                onChange: (v: number) => updateInputs({ outsourcingPremiumPct: v }),
              },
              {
                label: 'Capital expenditure override',
                val: `₹${(inputs.capexOverrideCrore ?? outputs.activeCapexCrore).toFixed(1)} Cr`,
                min: 0,
                max: 12,
                step: 0.2,
                num: inputs.capexOverrideCrore ?? outputs.activeCapexCrore,
                onChange: (v: number) => updateInputs({ capexOverrideCrore: v }),
              },
              {
                label: 'Additional annual OpEx',
                val: `₹${inputs.additionalOpexCrore.toFixed(1)} Cr`,
                min: 0.5,
                max: 5.0,
                step: 0.1,
                num: inputs.additionalOpexCrore,
                onChange: (v: number) => updateInputs({ additionalOpexCrore: v }),
              },
              {
                label: 'Emergency capacity buffer',
                val: `${inputs.emergencyCapacityBufferPct}%`,
                min: 0,
                max: 25,
                step: 1,
                num: inputs.emergencyCapacityBufferPct,
                onChange: (v: number) => updateInputs({ emergencyCapacityBufferPct: v }),
              },
              {
                label: 'Implementation delay',
                val: `${inputs.implementationDelayMonths} mo`,
                min: 0,
                max: 12,
                step: 1,
                num: inputs.implementationDelayMonths,
                onChange: (v: number) => updateInputs({ implementationDelayMonths: v }),
              },
            ].map((ctl) => (
              <div key={ctl.label}>
                <div className="flex justify-between">
                  <span className="text-[#374151]">{ctl.label}</span>
                  <span className="font-mono font-semibold tabular-nums text-[#111827]">{ctl.val}</span>
                </div>
                <input
                  type="range"
                  min={ctl.min}
                  max={ctl.max}
                  step={ctl.step}
                  value={ctl.num}
                  onChange={(e) => ctl.onChange(Number(e.target.value))}
                  className="w-full accent-[#0E5A6D]"
                />
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 space-y-5">
          <div className="rounded-[6px] border border-[#E5E7EB] bg-white overflow-x-auto">
            <div className="flex items-center justify-between border-b border-[#E5E7EB] px-5 py-3">
              <span className="text-[13px] font-semibold text-[#111827]">
                Three-option financial &amp; capacity comparison
              </span>
              <ProvenanceBadge provenance="DERIVED" />
            </div>
            <table className="w-full text-left text-[12.5px]">
              <thead className="border-b border-[#E5E7EB] bg-[#F9FAFB] text-[11.5px] font-medium text-[#6B7280]">
                <tr>
                  <th className="px-4 py-2.5">Alternative</th>
                  <th className="px-3 py-2.5 text-right">CapEx</th>
                  <th className="px-3 py-2.5 text-right">Peak cap.</th>
                  <th className="px-3 py-2.5 text-right">Shortfall</th>
                  <th className="px-3 py-2.5 text-right">Illust. contrib.</th>
                  <th className="px-4 py-2.5">Feasibility</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {outputs.comparisons.map((row) => (
                  <tr
                    key={row.optionId}
                    onClick={() => updateInputs({ selectedOption: row.optionId, capexOverrideCrore: null })}
                    className={`cursor-pointer hover:bg-[#F9FAFB] ${
                      inputs.selectedOption === row.optionId ? 'bg-[#0E5A6D]/5' : ''
                    }`}
                  >
                    <td className="px-4 py-2.5 font-medium text-[#111827]">{row.name}</td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums">₹{row.capexCrore.toFixed(2)} Cr</td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                      {row.effectivePeakCapacityLakh.toFixed(2)}L
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                      {row.capacityShortfallLakh.toFixed(2)}L
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                      ₹{row.illustrativeAnnualContributionCrore.toFixed(2)} Cr
                    </td>
                    <td className="px-4 py-2.5 text-[11.5px] font-semibold">
                      <span
                        className={
                          row.feasibilityRating === 'FEASIBLE'
                            ? 'text-[#047857]'
                            : row.feasibilityRating === 'STRAINED'
                            ? 'text-[#D97706]'
                            : 'text-[#DC2626]'
                        }
                      >
                        {row.feasibilityRating}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="rounded-[6px] border border-[#E5E7EB] bg-white p-5">
            <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-2.5">
              <span className="text-[13px] font-semibold text-[#111827]">
                Adaptive stage-gate engine (configurable thresholds)
              </span>
              <ProvenanceBadge provenance="ASSUMPTION" />
            </div>
            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {outputs.stageGates.map((g) => (
                <div key={g.stage} className="rounded-[5px] border border-[#E5E7EB] bg-[#F9FAFB] p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[12.5px] font-semibold text-[#111827]">
                      {g.stage}. {g.name}
                    </span>
                    <span
                      className={`text-[11px] font-semibold ${
                        g.status === 'PASS'
                          ? 'text-[#047857]'
                          : g.status === 'CONDITIONAL'
                          ? 'text-[#D97706]'
                          : 'text-[#DC2626]'
                      }`}
                    >
                      {g.status}
                    </span>
                  </div>
                  <p className="mt-1 text-[11.5px] text-[#4B5563]">{g.rationale}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-[6px] border border-[#DDD6FE] bg-[#F5F3FF] p-4 text-[12px]">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[#5B21B6]">
                Financial disclosure — unvalidated NPV / payback guardrail
              </span>
              <label className="flex items-center gap-1.5 text-[11.5px] font-medium text-[#5B21B6] cursor-pointer">
                <input
                  type="checkbox"
                  checked={inputs.enableIllustrativeDcfAssumptions}
                  onChange={(e) => updateInputs({ enableIllustrativeDcfAssumptions: e.target.checked })}
                />
                Show illustrative simple payback
              </label>
            </div>
            <p className="mt-1.5 text-[#374151]">
              Case exhibits provide ₹{CASE_FINANCIALS.strategicInvestmentCeilingCrore.toFixed(0)} Cr ceiling and {CASE_FINANCIALS.costOfCapitalPct}% cost of capital, but omit inputs required for audited NPV/IRR:
            </p>
            <ul className="mt-1 list-disc pl-5 text-[11.5px] text-[#4B5563]">
              {outputs.missingNpvInputs.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
            {inputs.enableIllustrativeDcfAssumptions && (
              <div className="mt-2 border-t border-[#DDD6FE] pt-2 font-mono text-[11.5px] text-[#5B21B6]">
                Illustrative simple payback (pre-tax, assumed unit cost):{' '}
                {outputs.illustrativeSimplePaybackYears !== null
                  ? `~${outputs.illustrativeSimplePaybackYears} years (not audited NPV)`
                  : 'N/A (₹0 CapEx or negative net contribution)'}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Assumptions Register */}
      <div className="rounded-[6px] border border-[#E5E7EB] bg-white overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#E5E7EB] px-5 py-3">
          <h3 className="text-[13.5px] font-semibold text-[#111827]">
            Centralized assumptions &amp; case exhibit reconciliation register
          </h3>
          <ProvenanceBadge provenance="ASSUMPTION" />
        </div>
        <div className="divide-y divide-[#E5E7EB]">
          {ASSUMPTIONS_REGISTER.map((item) => (
            <div key={item.id} className="grid grid-cols-1 gap-2 px-5 py-3.5 text-[12px] lg:grid-cols-12">
              <div className="lg:col-span-3">
                <span className="font-mono text-[11px] text-[#6B7280]">{item.id} · {item.category}</span>
                <div className="font-semibold text-[#111827]">{item.title}</div>
                <span className="mt-1 inline-block text-[11px] font-medium text-[#5B21B6]">{item.status}</span>
              </div>
              <div className="lg:col-span-5 text-[#374151]">{item.description}</div>
              <div className="lg:col-span-4 text-[#4B5563]">{item.impactOnModel}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
