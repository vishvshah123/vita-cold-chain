import React from 'react';
import { CASE_COMPANY, CASE_OPERATIONS } from '../../config/caseData';
import { DEMO_SHIPMENT_ID } from '../../config/scenarios';
import { formatSimClock } from '../../engines/simulationEngine';
import { useVitaStore } from '../../store/useVitaStore';
import { ProvenanceBadge } from '../shared/ProvenanceBadge';
import { TempTrendChart } from '../shared/TempTrendChart';

function downloadCsv(filename: string, rows: string[][]): void {
  const csv = rows
    .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    .join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export const AuditReportsModule: React.FC = () => {
  const shipments = useVitaStore((s) => s.shipments);
  const incidents = useVitaStore((s) => s.incidents);
  const auditEvents = useVitaStore((s) => s.auditEvents);
  const simTimeSec = useVitaStore((s) => s.simTimeSec);

  const primaryShipment = shipments.find((s) => s.id === DEMO_SHIPMENT_ID) ?? shipments[0];
  const primaryIncident = incidents[0] ?? null;

  const handleExportEventsCsv = () => {
    const header = [
      'Event ID',
      'Timestamp ISO',
      'Sim Time (s)',
      'Shipment ID',
      'Event Type',
      'Previous State',
      'New State',
      'Responsible Actor',
      'Evidence',
      'Required Next Action',
      'Provenance',
    ];
    const rows = auditEvents.map((e) => [
      e.id,
      e.timestampIso,
      String(e.simTimeSec),
      e.shipmentId,
      e.eventType,
      e.previousState,
      e.newState,
      e.responsibleActor,
      e.evidence,
      e.requiredNextAction,
      e.provenance,
    ]);
    downloadCsv(`VITA_Audit_Events_${DEMO_SHIPMENT_ID}.csv`, [header, ...rows]);
  };

  const handleExportKpiCsv = () => {
    const header = ['Metric', 'Value', 'Unit', 'Provenance'];
    const rows = [
      ['Annual Volume', String(CASE_OPERATIONS.annualVolumeLakhDoses), 'lakh doses', 'CASE_DATA'],
      ['Peak Period Capacity', String(CASE_OPERATIONS.peakPeriodCapacityLakhDoses), 'lakh doses', 'CASE_DATA'],
      ['Peak Utilisation', String(CASE_OPERATIONS.derivedPeakUtilizationPct), '%', 'DERIVED'],
      ['Baseline Excursion Rate', String(CASE_OPERATIONS.existingExcursionRatePct), '%', 'CASE_DATA'],
      ['Baseline Alarm Ack', String(CASE_OPERATIONS.avgAlarmAckMinutes), 'min', 'CASE_DATA'],
      ['VLL-DEMO-042 Payload Temp', primaryShipment.payloadTempC.toFixed(2), 'deg C', 'SIMULATED'],
      ['VLL-DEMO-042 Disposition', primaryShipment.disposition, 'QA state', 'SIMULATED'],
      ['Simulation Clock', formatSimClock(simTimeSec), 'mm:ss', 'SIMULATED'],
    ];
    downloadCsv('VITA_KPI_Summary.csv', [header, ...rows]);
  };

  return (
    <div className="space-y-5">
      <div className="no-print flex flex-wrap items-center justify-between gap-2 rounded-[6px] border border-[#E5E7EB] bg-white px-5 py-3">
        <div className="flex items-center gap-2.5">
          <h2 className="text-[14px] font-semibold text-[#111827]">Audit Trail &amp; Printable Incident Report</h2>
          <ProvenanceBadge provenance="SIMULATED" />
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExportEventsCsv}
            className="rounded-[5px] border border-[#D1D5DB] bg-white px-3 py-1.5 text-[12px] font-medium text-[#111827] hover:bg-[#F9FAFB]"
          >
            Export events CSV
          </button>
          <button
            type="button"
            onClick={handleExportKpiCsv}
            className="rounded-[5px] border border-[#D1D5DB] bg-white px-3 py-1.5 text-[12px] font-medium text-[#111827] hover:bg-[#F9FAFB]"
          >
            Export KPIs CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="rounded-[5px] bg-[#0E5A6D] px-3 py-1.5 text-[12px] font-medium text-white hover:bg-[#0A4655]"
          >
            Print incident dossier
          </button>
        </div>
      </div>

      <div className="print-only-full rounded-[6px] border border-[#E5E7EB] bg-white p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-[#111827] pb-3.5">
          <div>
            <div className="text-[11px] font-semibold text-[#0E5A6D]">{CASE_COMPANY.platformName}</div>
            <h3 className="mt-1 text-[18px] font-bold text-[#111827]">
              Cold-Chain Excursion &amp; Quality Disposition Dossier
            </h3>
            <p className="text-[12.5px] text-[#6B7280]">
              Simulated operational evidence record for {CASE_COMPANY.name}
            </p>
          </div>
          <div className="text-right font-mono text-[12px] text-[#374151]">
            <div>Ref: RPT-{primaryShipment.id}</div>
            <div>Sim clock: T+{formatSimClock(simTimeSec)}</div>
            <div>Status: {primaryShipment.status}</div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 rounded-[5px] border border-[#E5E7EB] bg-[#F9FAFB] p-3.5 text-[12px] sm:grid-cols-4">
          <div>
            <div className="text-[#6B7280]">Shipment / batch</div>
            <div className="font-mono font-semibold">{primaryShipment.id}</div>
            <div className="font-mono text-[11.5px]">{primaryShipment.batchId}</div>
          </div>
          <div>
            <div className="text-[#6B7280]">Corridor &amp; cargo</div>
            <div className="font-medium">{primaryShipment.routeLabel}</div>
            <div>{primaryShipment.doses.toLocaleString()} doses (+2°C to +8°C)</div>
          </div>
          <div>
            <div className="text-[#6B7280]">Peak / live payload</div>
            <div className="font-mono font-semibold tabular-nums">
              Peak: +{primaryIncident ? primaryIncident.peakPayloadTempC.toFixed(1) : primaryShipment.payloadTempC.toFixed(1)}°C
            </div>
            <div className="font-mono text-[11.5px] tabular-nums">Live: +{primaryShipment.payloadTempC.toFixed(1)}°C</div>
          </div>
          <div>
            <div className="text-[#6B7280]">QA final disposition</div>
            <div className="font-mono font-semibold">{primaryShipment.disposition}</div>
            <div className="text-[11.5px]">{primaryIncident?.qaReviewer ?? 'Pending QA Lead sign-off'}</div>
          </div>
        </div>

        <div>
          <div className="mb-1.5 text-[12px] font-medium text-[#6B7280]">
            Continuous telemetry trace (simulated)
          </div>
          <div className="rounded-[5px] border border-[#E5E7EB] p-3">
            <TempTrendChart history={primaryShipment.telemetryHistory} height={160} />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-[12.5px]">
          <div className="rounded-[5px] border border-[#E5E7EB] p-3.5">
            <div className="text-[11.5px] font-medium text-[#6B7280]">Quality assessment &amp; actions taken</div>
            <p className="mt-1.5 text-[#111827]">
              {primaryIncident
                ? primaryIncident.qaStabilityNotes ??
                  `Root cause: ${primaryIncident.rootCause}. Actions: ${
                    primaryIncident.correctiveActions.join(' | ') || 'Awaiting intervention.'
                  }`
                : 'No temperature excursion recorded in current simulation cycle.'}
            </p>
          </div>
          <div className="rounded-[5px] border border-[#E5E7EB] p-3.5">
            <div className="text-[11.5px] font-medium text-[#6B7280]">CAPA &amp; outstanding issues</div>
            <p className="mt-1.5 text-[#111827]">
              {primaryIncident
                ? `${primaryIncident.capaId}: ${primaryIncident.capaSummary}`
                : 'None open. Logger continuity at 100%.'}
            </p>
          </div>
        </div>

        <div>
          <div className="mb-1.5 text-[12px] font-medium text-[#6B7280]">
            Immutable event chronology ({auditEvents.length} records)
          </div>
          <div className="overflow-x-auto rounded-[5px] border border-[#E5E7EB]">
            <table className="w-full text-left text-[11.5px]">
              <thead className="border-b border-[#E5E7EB] bg-[#F9FAFB] text-[11px] font-medium text-[#6B7280]">
                <tr>
                  <th className="px-3 py-2">ID</th>
                  <th className="px-3 py-2">Sim time</th>
                  <th className="px-3 py-2">Type</th>
                  <th className="px-3 py-2">Transition</th>
                  <th className="px-3 py-2">Actor</th>
                  <th className="px-3 py-2">Evidence</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {auditEvents.map((evt) => (
                  <tr key={evt.id}>
                    <td className="px-3 py-2 font-mono">{evt.id}</td>
                    <td className="px-3 py-2 font-mono tabular-nums">T+{formatSimClock(evt.simTimeSec)}</td>
                    <td className="px-3 py-2 font-medium">{evt.eventType}</td>
                    <td className="px-3 py-2 font-mono text-[11px]">
                      {evt.previousState} → {evt.newState}
                    </td>
                    <td className="px-3 py-2 font-medium text-[#0E5A6D]">{evt.responsibleActor}</td>
                    <td className="px-3 py-2 text-[#374151]">{evt.evidence}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
