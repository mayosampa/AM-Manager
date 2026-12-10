import React from 'react';
import type { PitchType } from '../../../types';

interface PitchTypeSegmentedSwitchProps {
  value: PitchType;
  onChange: (next: PitchType) => void;
  compact?: boolean;
}

export const PitchTypeSegmentedSwitch: React.FC<PitchTypeSegmentedSwitchProps> = ({
  value,
  onChange,
  compact = false,
}) => {
  return (
    <div
      role="group"
      aria-label="Modo de campo"
      className="inline-flex items-center p-0.5 rounded-md bg-slate-100 border border-slate-200 shrink-0"
    >
      <button
        type="button"
        onClick={() => onChange('full')}
        className={`h-6 ${compact ? 'px-1.5 sm:px-2 text-[10.5px]' : 'px-2.5 text-[11px]'} rounded font-semibold transition-colors cursor-pointer whitespace-nowrap ${
          value === 'full'
            ? 'bg-white text-[#059669] shadow-xs border border-emerald-200/70'
            : 'text-slate-600 hover:text-slate-900'
        }`}
      >
        <span className={compact ? 'sm:hidden' : 'hidden'}>Completo</span>
        <span className={compact ? 'hidden sm:inline' : ''}>Campo Completo</span>
      </button>
      <button
        type="button"
        onClick={() => onChange('half')}
        className={`h-6 ${compact ? 'px-1.5 sm:px-2 text-[10.5px]' : 'px-2.5 text-[11px]'} rounded font-semibold transition-colors cursor-pointer whitespace-nowrap ${
          value === 'half'
            ? 'bg-white text-[#059669] shadow-xs border border-emerald-200/70'
            : 'text-slate-600 hover:text-slate-900'
        }`}
      >
        <span className={compact ? 'sm:hidden' : 'hidden'}>Medio</span>
        <span className={compact ? 'hidden sm:inline' : ''}>Medio Campo</span>
      </button>
    </div>
  );
};
