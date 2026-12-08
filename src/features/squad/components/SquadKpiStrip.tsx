import React from 'react';
import type { Player } from '../../../types';
import { isActiveRoster, isCallable } from '../domain/availability';
import type { SquadStatusFilter } from '../hooks/useSquadManagement';
import type { PlayerDisciplineSummary } from '../../discipline/domain/disciplineCalculator';

interface SquadKpiStripProps {
  players: Player[];
  statusFilter: SquadStatusFilter;
  disciplineMap: Record<string, PlayerDisciplineSummary>;
  onSelectFilter: (filter: SquadStatusFilter) => void;
}

export const SquadKpiStrip: React.FC<SquadKpiStripProps> = ({
  players,
  statusFilter,
  disciplineMap,
  onSelectFilter,
}) => {
  const activeCount = players.filter(isActiveRoster).length;
  const availableCount = players.filter(p => isCallable(p) && disciplineMap[p.id]?.status !== 'sancionado').length;
  const injuredCount = players.filter(p => isActiveRoster(p) && p.status === 'injured').length;
  const suspendedCount = players.filter(
    p => isActiveRoster(p) && (Boolean(p.isSuspended) || disciplineMap[p.id]?.status === 'sancionado')
  ).length;
  const unavailableCount = players.filter(p => isActiveRoster(p) && p.status === 'unavailable').length;

  const toggle = (key: SquadStatusFilter) => {
    onSelectFilter(statusFilter === key ? 'all' : key);
  };

  const cards = [
    { id: 'all' as const, label: 'Plantilla Activa', count: activeCount, dot: 'bg-slate-800', ring: 'ring-slate-400' },
    { id: 'available' as const, label: 'Disponibles', count: availableCount, dot: 'bg-emerald-500', ring: 'ring-emerald-500' },
    { id: 'injured' as const, label: 'Lesionados', count: injuredCount, dot: 'bg-amber-500', ring: 'ring-amber-500' },
    { id: 'suspended' as const, label: 'Sancionados', count: suspendedCount, dot: 'bg-rose-500', ring: 'ring-rose-500' },
    { id: 'unavailable' as const, label: 'Ausentes', count: unavailableCount, dot: 'bg-slate-400', ring: 'ring-slate-400' },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
      {cards.map((c, idx) => {
        const isActive = statusFilter === c.id;
        return (
          <button
            key={c.id}
            type="button"
            onClick={() => (c.id === 'all' ? onSelectFilter('all') : toggle(c.id))}
            className={`bg-white border rounded-lg px-4 py-3 text-left transition-all cursor-pointer shadow-xs ${
              idx === 4 ? 'col-span-2 sm:col-span-1' : ''
            } ${isActive ? `border-slate-300 ring-1 ${c.ring}` : 'border-slate-200 hover:border-slate-300'}`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10.5px] font-semibold text-slate-500 uppercase tracking-wider">{c.label}</span>
              <span className={`w-2 h-2 rounded-full ${c.dot}`} />
            </div>
            <span className="font-mono tabular-nums text-[22px] font-bold text-slate-900">{c.count}</span>
          </button>
        );
      })}
    </div>
  );
};
