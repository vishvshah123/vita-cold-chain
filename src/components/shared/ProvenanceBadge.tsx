import React from 'react';
import type { DataProvenance } from '../../config/types';

const LABELS: Record<DataProvenance, { label: string; dot: string; text: string; darkText: string }> = {
  CASE_DATA: {
    label: 'Case baseline',
    dot: 'bg-[#0E5A6D]',
    text: 'text-[#4B5563]',
    darkText: 'text-slate-400',
  },
  DERIVED: {
    label: 'Derived',
    dot: 'bg-[#64748B]',
    text: 'text-[#4B5563]',
    darkText: 'text-slate-400',
  },
  SIMULATED: {
    label: 'Simulated',
    dot: 'bg-[#D97706]',
    text: 'text-[#92400E]',
    darkText: 'text-amber-300/90',
  },
  ASSUMPTION: {
    label: 'Assumption',
    dot: 'bg-[#6D28D9]',
    text: 'text-[#5B21B6]',
    darkText: 'text-violet-300/90',
  },
  TARGET: {
    label: 'Target SLA',
    dot: 'bg-[#059669]',
    text: 'text-[#065F46]',
    darkText: 'text-emerald-300/90',
  },
};

export const ProvenanceBadge: React.FC<{
  provenance: DataProvenance;
  dark?: boolean;
  customLabel?: string;
}> = ({ provenance, dark = false, customLabel }) => {
  const style = LABELS[provenance];
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-[11px] font-medium ${
        dark ? style.darkText : style.text
      }`}
    >
      <span className={`inline-block h-1.5 w-1.5 rounded-full ${style.dot}`} />
      <span>{customLabel ?? style.label}</span>
    </span>
  );
};
