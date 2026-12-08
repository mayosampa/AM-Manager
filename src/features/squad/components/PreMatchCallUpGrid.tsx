import React from 'react';
import { AlertTriangle, Check, Lock } from 'lucide-react';
import type { Player } from '../../../types';
import type { PlayerDisciplineSummary } from '../../discipline/domain/disciplineCalculator';

interface PreMatchCallUpGridProps {
  players: Player[];
  selectedIds: Set<string>;
  disciplineMap: Record<string, PlayerDisciplineSummary>;
  onTogglePlayer: (player: Player) => void;
}

export const PreMatchCallUpGrid: React.FC<PreMatchCallUpGridProps> = ({
  players,
  selectedIds,
  disciplineMap,
  onTogglePlayer,
}) => {
  return (
    <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
      <div className="flex items-center justify-between pb-3.5 mb-4 border-b border-slate-200">
        <h2 className="text-[13px] font-bold text-slate-900">Selección de Plantilla para el Partido</h2>
        <span className="font-mono tabular-nums bg-slate-100 border border-slate-200 text-slate-900 px-2.5 py-0.5 rounded text-[11px] font-semibold">
          {selectedIds.size} / {players.length}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {players.map(p => {
          const isSelected = selectedIds.has(p.id);
          const disc = disciplineMap[p.id];
          const isSuspended = Boolean(p.isSuspended) || disc?.status === 'sancionado';
          const isWarned = !isSuspended && disc?.status === 'apercibido';

          return (
            <div
              key={p.id}
              onClick={() => onTogglePlayer(p)}
              className={`flex items-center gap-3 px-3 py-2.5 select-none rounded-lg border transition-colors cursor-pointer ${
                isSuspended && isSelected
                  ? 'bg-rose-50 border-rose-400'
                  : isSuspended
                  ? 'bg-rose-50/40 border-rose-200 opacity-75 hover:opacity-100'
                  : isSelected
                  ? 'bg-emerald-50/60 border-emerald-300'
                  : 'bg-slate-50 border-slate-200 opacity-75 hover:opacity-100'
              }`}
            >
              <div
                className={`w-4 h-4 rounded-[4px] flex items-center justify-center border shrink-0 transition-colors ${
                  isSelected
                    ? isSuspended
                      ? 'bg-rose-600 border-rose-600'
                      : 'bg-[#059669] border-[#059669]'
                    : 'bg-white border-slate-300'
                }`}
              >
                {isSelected && <Check className="w-3 h-3 text-white stroke-[2.5]" />}
              </div>

              <span className="w-7 h-7 rounded font-mono bg-white border border-slate-200 flex items-center justify-center font-bold text-[11px] text-slate-700 shrink-0">
                {p.number}
              </span>

              <div className="flex flex-col min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className={`text-[13px] font-semibold truncate ${isSelected ? 'text-slate-900' : 'text-slate-600'}`}>
                    {p.name}
                  </span>
                  {isSuspended && (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-rose-100 border border-rose-300 text-rose-800 font-mono text-[10px] font-bold shrink-0">
                      <Lock className="w-2.5 h-2.5" /> Sancionado
                    </span>
                  )}
                  {isWarned && disc && (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-100 border border-amber-300 text-amber-900 font-mono text-[10px] font-bold shrink-0">
                      <AlertTriangle className="w-2.5 h-2.5 text-amber-600" /> Apercibido ({disc.cycleYellows}/{disc.cycleLimit} 🟨)
                    </span>
                  )}
                  {!isSuspended && !isWarned && disc && disc.cycleYellows > 0 && (
                    <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-slate-600 font-mono text-[10px] shrink-0">
                      {disc.cycleYellows}/{disc.cycleLimit} 🟨
                    </span>
                  )}
                </div>
                <span className="text-[11px] text-slate-500">{p.positionGroup}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
