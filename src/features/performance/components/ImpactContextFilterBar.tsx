import React from 'react';
import { FileSpreadsheet, FileText, Filter, Info, Loader2 } from 'lucide-react';
import type {
  ImpactFilters,
  ImpactMatchTypeFilter,
  ImpactOpponentTierFilter,
  ImpactVenueFilter,
} from '../domain/onPitchImpactCalculator';

interface ImpactContextFilterBarProps {
  filters: ImpactFilters;
  hasStandings: boolean;
  validMatchesCount: number;
  totalCandidateMatches: number;
  exportingExcel: boolean;
  exportingPdf: boolean;
  onChangeFilters: (next: ImpactFilters) => void;
  onExportExcel: () => void;
  onExportPdf: () => void;
}

const COMP_OPTIONS: Array<{ value: ImpactMatchTypeFilter; label: string }> = [
  { value: 'all', label: 'Todos' },
  { value: 'Liga', label: 'Liga' },
  { value: 'Copa', label: 'Copa' },
  { value: 'Amistoso', label: 'Amistoso' },
];

const VENUE_OPTIONS: Array<{ value: ImpactVenueFilter; label: string }> = [
  { value: 'all', label: 'Todos' },
  { value: 'home', label: 'Local' },
  { value: 'away', label: 'Visitante' },
];

const TIER_OPTIONS: Array<{ value: ImpactOpponentTierFilter; label: string }> = [
  { value: 'all', label: 'Todos' },
  { value: 'top5', label: 'Top 5' },
  { value: 'bottom', label: 'Zona Baja' },
];

export const ImpactContextFilterBar: React.FC<ImpactContextFilterBarProps> = ({
  filters,
  hasStandings,
  validMatchesCount,
  totalCandidateMatches,
  exportingExcel,
  exportingPdf,
  onChangeFilters,
  onExportExcel,
  onExportPdf,
}) => {
  const excludedCount = Math.max(0, totalCandidateMatches - validMatchesCount);

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-xs space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500 mr-0.5">
            <Filter className="w-3.5 h-3.5 text-[#059669]" />
            Contexto
          </span>

          <label className="flex items-center gap-1.5 text-[11.5px] text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1">
            <span className="font-medium">Competición:</span>
            <select
              value={filters.matchType}
              onChange={e => onChangeFilters({ ...filters, matchType: e.target.value as ImpactMatchTypeFilter })}
              className="bg-transparent font-semibold text-slate-900 focus:outline-none cursor-pointer"
            >
              {COMP_OPTIONS.map(o => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </label>

          <label className="flex items-center gap-1.5 text-[11.5px] text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1">
            <span className="font-medium">Escenario:</span>
            <select
              value={filters.venue}
              onChange={e => onChangeFilters({ ...filters, venue: e.target.value as ImpactVenueFilter })}
              className="bg-transparent font-semibold text-slate-900 focus:outline-none cursor-pointer"
            >
              {VENUE_OPTIONS.map(o => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </label>

          {hasStandings && (
            <label className="flex items-center gap-1.5 text-[11.5px] text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1">
              <span className="font-medium">Exigencia:</span>
              <select
                value={filters.opponentTier}
                onChange={e => onChangeFilters({ ...filters, opponentTier: e.target.value as ImpactOpponentTierFilter })}
                className="bg-transparent font-semibold text-slate-900 focus:outline-none cursor-pointer"
              >
                {TIER_OPTIONS.map(o => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </label>
          )}

          <label className="flex items-center gap-1.5 text-[11.5px] text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1">
            <span className="font-medium">Mín. min:</span>
            <input
              type="number"
              min={0}
              max={3000}
              step={15}
              value={filters.minMinutes}
              onChange={e => onChangeFilters({ ...filters, minMinutes: Math.max(0, Number(e.target.value) || 0) })}
              className="w-14 bg-white border border-slate-200 rounded px-1.5 py-0.5 font-mono tabular-nums text-[11.5px] font-bold text-slate-900 text-right focus:border-[#059669] focus:outline-none"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            title={
              excludedCount > 0
                ? `${excludedCount} partido(s) excluido(s) por no tener cronología completa de goles/cambios.`
                : 'Todos los partidos filtrados tienen cronología válida.'
            }
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-[11px] font-mono tabular-nums text-slate-600"
          >
            <Info className="w-3.5 h-3.5 text-[#059669] shrink-0" />
            <span>
              {validMatchesCount} de {totalCandidateMatches} partidos con cronología
            </span>
          </span>

          <button
            type="button"
            onClick={onExportExcel}
            disabled={exportingExcel || validMatchesCount === 0}
            className="h-8 px-3 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-[12px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
          >
            {exportingExcel ? <Loader2 className="w-3.5 h-3.5 animate-spin text-[#059669]" /> : <FileSpreadsheet className="w-3.5 h-3.5 text-[#059669]" />}
            <span>Exportar Excel</span>
          </button>

          <button
            type="button"
            onClick={onExportPdf}
            disabled={exportingPdf || validMatchesCount === 0}
            className="h-8 px-3 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-[12px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
          >
            {exportingPdf ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileText className="w-3.5 h-3.5" />}
            <span>Exportar PDF</span>
          </button>
        </div>
      </div>
    </div>
  );
};
