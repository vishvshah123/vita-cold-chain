import React, { useState } from 'react';
import { canAllocateBatch } from '../../engines/qualityRules';
import { useVitaStore } from '../../store/useVitaStore';
import { ProvenanceBadge } from '../shared/ProvenanceBadge';

export const InventoryBatchModule: React.FC = () => {
  const batches = useVitaStore((s) => s.batches);
  const allocateBatchDoses = useVitaStore((s) => s.allocateBatchDoses);
  const [selectedBatchId, setSelectedBatchId] = useState(batches[0]?.batchId ?? '');
  const [allocMessage, setAllocMessage] = useState<string | null>(null);

  const selectedBatch = batches.find((b) => b.batchId === selectedBatchId) ?? batches[0];

  const handleTestAllocate = (batchId: string) => {
    const res = allocateBatchDoses(batchId, 200);
    setAllocMessage(res.message);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[6px] border border-[#E5E7EB] bg-white px-5 py-3">
        <div className="flex items-center gap-2.5">
          <h2 className="text-[14px] font-semibold text-[#111827]">Inventory &amp; Batch Traceability (FEFO Enforced)</h2>
          <ProvenanceBadge provenance="SIMULATED" customLabel="Fictional batches" />
        </div>
        <span className="text-[12px] text-[#6B7280]">
          Quarantined or rejected batches are strictly blocked from delivery allocation.
        </span>
      </div>

      {allocMessage && (
        <div className="rounded-[6px] border border-[#0E5A6D]/35 bg-white px-4 py-2.5 text-[12.5px] text-[#111827]">
          {allocMessage}
        </div>
      )}

      <div className="rounded-[6px] border border-[#E5E7EB] bg-white overflow-x-auto">
        <table className="w-full text-left text-[12.5px]">
          <thead className="border-b border-[#E5E7EB] bg-[#F9FAFB] text-[11.5px] font-medium text-[#6B7280]">
            <tr>
              <th className="px-5 py-2.5">FEFO rank</th>
              <th className="px-4 py-2.5">Batch ID</th>
              <th className="px-4 py-2.5">Product (simulated)</th>
              <th className="px-4 py-2.5">Expiry</th>
              <th className="px-4 py-2.5 text-right">Available / Total</th>
              <th className="px-4 py-2.5">Location</th>
              <th className="px-4 py-2.5">Status</th>
              <th className="px-5 py-2.5 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB]">
            {[...batches]
              .sort((a, b) => a.fefoRank - b.fefoRank)
              .map((b) => {
                const avail = b.dosesTotal - b.dosesAllocated;
                const rule = canAllocateBatch(b);
                const isQuarantined = b.status === 'QUARANTINED' || b.status === 'REJECTED';
                const isNearExpiry = b.status === 'NEAR_EXPIRY_PRIORITY';

                return (
                  <tr
                    key={b.batchId}
                    onClick={() => setSelectedBatchId(b.batchId)}
                    className={`cursor-pointer hover:bg-[#F9FAFB] ${
                      selectedBatch?.batchId === b.batchId ? 'bg-[#0E5A6D]/5' : ''
                    }`}
                  >
                    <td className="px-5 py-3 font-medium">
                      {isQuarantined ? 'Hold' : `#${b.fefoRank}`}
                    </td>
                    <td className="px-4 py-3 font-mono font-semibold text-[#111827]">{b.batchId}</td>
                    <td className="px-4 py-3 text-[#374151]">{b.vaccineName}</td>
                    <td className="px-4 py-3 font-mono text-[12px] tabular-nums">
                      {b.expiryDate}{' '}
                      <span className={b.daysToExpiry <= 45 ? 'text-[#D97706] font-semibold' : 'text-[#6B7280]'}>
                        ({b.daysToExpiry}d)
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-[12px] tabular-nums">
                      {avail.toLocaleString()} / {b.dosesTotal.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-[#4B5563]">{b.locationLabel}</td>
                    <td className="px-4 py-3 text-[12px] font-medium">
                      <span
                        className={
                          isQuarantined
                            ? 'text-[#DC2626]'
                            : isNearExpiry
                            ? 'text-[#D97706]'
                            : 'text-[#047857]'
                        }
                      >
                        {b.status}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleTestAllocate(b.batchId);
                        }}
                        className={`rounded-[4px] border px-2.5 py-1 text-[11.5px] font-medium ${
                          rule.allowed
                            ? 'border-[#0E5A6D] text-[#0E5A6D] hover:bg-[#0E5A6D] hover:text-white'
                            : 'border-[#FCA5A5] bg-[#FEF2F2] text-[#DC2626]'
                        }`}
                      >
                        {rule.allowed ? 'Allocate 200' : 'Test hold lock'}
                      </button>
                    </td>
                  </tr>
                );
              })}
          </tbody>
        </table>
      </div>

      {selectedBatch && (
        <div className="rounded-[6px] border border-[#E5E7EB] bg-white p-5">
          <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-2.5">
            <span className="text-[13px] font-semibold text-[#111827]">
              Batch movement &amp; custody history — <span className="font-mono">{selectedBatch.batchId}</span>
            </span>
            <span className="text-[12px] text-[#6B7280]">{selectedBatch.manufacturer}</span>
          </div>
          <div className="mt-3 space-y-2">
            {selectedBatch.movementHistory.map((m, i) => (
              <div key={i} className="flex flex-wrap items-center justify-between border-l-2 border-[#0E5A6D] pl-3 text-[12.5px]">
                <div>
                  <span className="font-mono text-[11.5px] text-[#6B7280] mr-2">{m.date}</span>
                  <span className="font-medium text-[#111827]">{m.event}</span>
                  <span className="text-[#6B7280]"> · {m.location}</span>
                </div>
                <span className="text-[12px] font-medium text-[#0E5A6D]">{m.actor}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
