import React from 'react';
import { FileSpreadsheet, Filter, Loader2, Plus, Printer, Search, X } from 'lucide-react';
import type { Player, PositionGroup } from '../../../types';
import { isActiveRoster, isCallable } from '../domain/availability';
import type { SquadStatusFilter } from '../hooks/useSquadManagement';
import type { PlayerDisciplineSummary } from '../../discipline/domain/disciplineCalculator';

interface SquadToolbarAndFiltersProps {
  players: Player[];
  activeTab: PositionGroup;
  onChangeTab: (tab: PositionGroup) => void;
  statusFilter: SquadStatusFilter;
  onChangeStatusFilter: (filter: SquadStatusFilter) => void;
  searchQuery: string;
  onChangeSearch: (q: string) => void;
  isGeneratingPdf: boolean;
  disciplineMap: Record<string, PlayerDisciplineSummary>;
  onOpenImport: () => void;
  onGeneratePdf: () => void;
  onOpenNewPlayer: () => void;
}

const POSITION_TABS: PositionGroup[] = ['Todos', 'Porteros', 'Defensas', 'Medios', 'Delanteros'];

export const SquadToolbarAndFilters: React.FC<SquadToolbarAndFiltersProps> = ({
  players,
  activeTab,
  onChangeTab,
  statusFilter,
  onChangeStatusFilter,
  searchQuery,
  onChangeSearch,
  isGeneratingPdf,
  disciplineMap,
  onOpenImport,
  onGeneratePdf,
  onOpenNewPlayer,
}) => {
  const statusPills: Array<{ id: SquadStatusFilter; label: string; count: number; dot: string }> = [
    { id: 'all', label: 'Todos', count: players.filter(isActiveRoster).length, dot: 'bg-slate-800' },
    {
      id: 'available',
      label: 'Disponibles',
      count: players.filter(p => isCallable(p) && disciplineMap[p.id]?.status !== 'sancionado').length,
      dot: 'bg-emerald-500',
    },
    { id: 'injured', label: 'Lesionados', count: players.filter(p => isActiveRoster(p) && p.status === 'injured').length, dot: 'bg-amber-500' },
    {
      id: 'suspended',
      label: 'Sancionados',
      count: players.filter(p => isActiveRoster(p) && (Boolean(p.isSuspended) || disciplineMap[p.id]?.status === 'sancionado')).length,
      dot: 'bg-rose-500',
    },
    { id: 'unavailable', label: 'Ausentes', count: players.filter(p => isActiveRoster(p) && p.status === 'unavailable').length, dot: 'bg-slate-400' },
    { id: 'archived', label: 'Bajas', count: players.filter(p => !isActiveRoster(p)).length, dot: 'bg-slate-300' },
  ];

  return (
    <div className="space-y-2.5 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2.5 min-w-0">
        <div className="flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200 min-w-0 max-w-full">
          {POSITION_TABS.map(tab => (
            <button
              key={tab}
              type="button"
              onClick={() => onChangeTab(tab)}
              className={`h-7 px-2.5 rounded-md text-[12px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === tab
                  ? 'bg-white text-slate-900 font-semibold shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 min-w-0 flex-1 sm:flex-initial justify-end">
          <div className="relative flex-1 min-w-[160px] sm:w-44">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar jugador..."
              value={searchQuery}
              onChange={e => onChangeSearch(e.target.value)}
              className="w-full h-8 bg-white border border-slate-200 rounded-md pl-8 pr-3 text-[12px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#059669]"
            />
          </div>

          <button
            type="button"
            onClick={onOpenImport}
            className="h-8 px-2.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-md hover:bg-emerald-100 transition-colors flex items-center justify-center gap-1.5 text-[12px] font-semibold cursor-pointer whitespace-nowrap"
            title="Importar plantilla propia desde CSV o Excel"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-[#059669]" />
            <span>Importar Plantilla (CSV / Excel)</span>
          </button>

          <button
            type="button"
            onClick={onGeneratePdf}
            disabled={isGeneratingPdf}
            className="h-8 px-2.5 bg-white border border-slate-200 text-slate-700 rounded-md hover:bg-slate-50 hover:border-slate-300 transition-colors flex items-center justify-center gap-1.5 text-[12px] font-medium disabled:opacity-50 cursor-pointer whitespace-nowrap"
            title="Exportar Plantilla PDF"
          >
            {isGeneratingPdf ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Printer className="w-3.5 h-3.5 text-slate-500" />}
            <span>PDF</span>
          </button>

          <button
            type="button"
            onClick={onOpenNewPlayer}
            className="h-8 px-3 bg-[#059669] hover:bg-[#047857] text-white rounded-md transition-colors flex items-center gap-1.5 text-[12px] font-semibold cursor-pointer whitespace-nowrap shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Nuevo</span>
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 min-w-0 px-0.5 py-0.5">
        <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider shrink-0 mr-1 flex items-center gap-1">
          <Filter className="w-3 h-3 text-slate-400" /> Estado:
        </span>
        {statusPills.map(st => {
          const active = statusFilter === st.id;
          return (
            <button
              key={st.id}
              type="button"
              onClick={() => onChangeStatusFilter(st.id)}
              className={`h-7 px-2.5 rounded-full text-[11px] font-medium transition-colors flex items-center gap-1.5 shrink-0 cursor-pointer border ${
                active
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${active ? 'bg-white' : st.dot}`} />
              <span>{st.label}</span>
              <span className={`text-[10px] font-mono tabular-nums ${active ? 'text-slate-300' : 'text-slate-400'}`}>
                ({st.count})
              </span>
            </button>
          );
        })}
        {statusFilter !== 'all' && (
          <button
            type="button"
            onClick={() => onChangeStatusFilter('all')}
            className="h-7 px-2 text-[11px] text-slate-500 hover:text-slate-900 hover:underline shrink-0 flex items-center gap-1 cursor-pointer"
          >
            <X className="w-3 h-3" /> Limpiar
          </button>
        )}
      </div>
    </div>
  );
};
