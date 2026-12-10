import { useState, useMemo, useCallback } from 'react';
import { Activity, BarChart3, Eye, FileSpreadsheet, FileText } from 'lucide-react';
import { useTeamPerformanceData } from '../hooks/useTeamStats';
import { useTeam } from '../context/TeamContext';
import { exportPerformanceToExcel, exportPerformanceToPDF } from '../services/performanceExport';
import { IndividualStatsTable, type IndividualSortKey } from '../features/performance/components/IndividualStatsTable';
import { IndividualStatsModals } from '../features/performance/components/IndividualStatsModals';
import { OnPitchImpactScreen } from '../features/performance/components/OnPitchImpactScreen';
import {
  buildEnrichedPerformanceRows,
  resolvePerformanceStatsConfig,
  type EnrichedPlayerPerformanceRow,
} from '../features/performance/domain/statsCatalog';

function getSortValue(row: EnrichedPlayerPerformanceRow, key: IndividualSortKey): string | number {
  if (key === 'yellowCycle') return row.yellowCycleSortValue;
  const val = row[key];
  return val === null || val === undefined ? -Infinity : val;
}

export function PlayerStatistics() {
  const { activeTeam, statMetrics, teamSettings } = useTeam();
  const { stats: rawStats, matches } = useTeamPerformanceData();
  const [moduleView, setModuleView] = useState<'individual' | 'impact'>('individual');
  const [sortKey, setSortKey] = useState<IndividualSortKey>('goals');
  const [sortDesc, setSortDesc] = useState(true);
  const [showOnlyActive, setShowOnlyActive] = useState(true);
  const [isColumnsModalOpen, setIsColumnsModalOpen] = useState(false);
  const [selectedPlayerModalId, setSelectedPlayerModalId] = useState<string | null>(null);

  const statsConfig = useMemo(
    () => resolvePerformanceStatsConfig(teamSettings?.performanceStatsConfig, statMetrics),
    [teamSettings?.performanceStatsConfig, statMetrics]
  );

  const playerLookup = useMemo(() => {
    const map = new Map<string, { photoUrl?: string; position?: string; number?: number; name?: string }>();
    (activeTeam?.players || []).filter(Boolean).forEach(p => {
      map.set(String(p.id), { photoUrl: p.photoUrl || p.avatar, position: p.position, number: p.number, name: p.name });
    });
    return map;
  }, [activeTeam?.players]);

  const enrichedRows = useMemo(() => {
    const baseFiltered = !showOnlyActive
      ? rawStats
      : rawStats.filter(s =>
          (activeTeam?.players || []).some(p => p && p.isActive !== false && p.id === s.playerId)
        );
    return buildEnrichedPerformanceRows({
      baseStats: baseFiltered,
      players: activeTeam?.players || [],
      matches,
      teamId: activeTeam?.id || '',
      modality: activeTeam?.modality || 'F11',
      standings: teamSettings?.rfafLink?.standings,
      disciplineRules: teamSettings?.disciplineRules,
    });
  }, [rawStats, showOnlyActive, activeTeam?.players, activeTeam?.id, activeTeam?.modality, matches, teamSettings?.rfafLink?.standings, teamSettings?.disciplineRules]);

  const handleSort = useCallback((key: IndividualSortKey) => {
    setSortKey(prev => {
      if (prev === key) { setSortDesc(d => !d); return prev; }
      setSortDesc(true);
      return key;
    });
  }, []);

  const sortedRows = useMemo(() => {
    return [...enrichedRows].sort((a, b) => {
      const aVal = getSortValue(a, sortKey);
      const bVal = getSortValue(b, sortKey);
      if (typeof aVal === 'string' && typeof bVal === 'string') {
        return sortDesc ? bVal.localeCompare(aVal) : aVal.localeCompare(bVal);
      }
      if (aVal < bVal) return sortDesc ? 1 : -1;
      if (aVal > bVal) return sortDesc ? -1 : 1;
      return 0;
    });
  }, [enrichedRows, sortKey, sortDesc]);

  const selectedPlayer = useMemo(
    () => (selectedPlayerModalId ? sortedRows.find(s => String(s.playerId) === selectedPlayerModalId) || null : null),
    [selectedPlayerModalId, sortedRows]
  );

  return (
    <div className="flex flex-col w-full max-w-[1600px] mx-auto pb-20 space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-xs flex flex-col gap-3.5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h1 className="text-[19px] font-bold text-slate-900 flex items-center gap-2 tracking-tight">
              <BarChart3 className="w-5 h-5 text-[#059669] shrink-0" />
              Rendimiento de Plantilla
            </h1>
            <p className="text-[12px] text-slate-500 mt-0.5">
              {moduleView === 'individual'
                ? 'Estadísticas individuales sincronizadas con tu catálogo configurado.'
                : 'Análisis automático de impacto colectivo en el campo cada 90 minutos (On/Off, Var. pts y parejas).'}
            </p>
          </div>

          <div className="inline-flex items-center bg-slate-100 border border-slate-200 p-1 rounded-xl self-start">
            <button type="button" onClick={() => setModuleView('individual')} className={`px-3.5 py-1.5 rounded-lg text-[12px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${moduleView === 'individual' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}>
              <BarChart3 className={`w-3.5 h-3.5 ${moduleView === 'individual' ? 'text-[#059669]' : 'text-slate-400'}`} />
              <span>Estadísticas Individuales</span>
            </button>
            <button type="button" onClick={() => setModuleView('impact')} className={`px-3.5 py-1.5 rounded-lg text-[12px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${moduleView === 'impact' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}>
              <Activity className={`w-3.5 h-3.5 ${moduleView === 'impact' ? 'text-[#059669]' : 'text-slate-400'}`} />
              <span>Impacto en el Campo (/ 90')</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-3 border-t border-slate-100">
          <label className="flex items-center gap-2 cursor-pointer px-2.5 h-8 rounded-lg bg-slate-50 border border-slate-200">
            <input type="checkbox" className="rounded border-slate-300 text-[#059669] focus:ring-0" checked={showOnlyActive} onChange={() => setShowOnlyActive(v => !v)} />
            <span className="text-[12px] font-medium text-slate-700">Ocultar bajas</span>
          </label>

          {moduleView === 'individual' && (
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => setIsColumnsModalOpen(true)} className="h-8 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-[12px] inline-flex items-center gap-1.5 cursor-pointer">
                <Eye className="w-3.5 h-3.5 text-[#059669]" /> Columnas
              </button>
              <button type="button" onClick={() => void exportPerformanceToExcel(sortedRows, statsConfig)} className="h-8 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-[12px] inline-flex items-center gap-1.5 cursor-pointer">
                <FileSpreadsheet className="w-3.5 h-3.5 text-[#059669]" /> Exportar Excel
              </button>
              <button type="button" onClick={() => void exportPerformanceToPDF(sortedRows, statsConfig, activeTeam?.name, teamSettings?.crestUrl)} className="h-8 px-3 rounded-lg bg-[#059669] hover:bg-[#047857] text-white font-semibold text-[12px] inline-flex items-center gap-1.5 cursor-pointer">
                <FileText className="w-3.5 h-3.5" /> Exportar PDF
              </button>
            </div>
          )}
        </div>
      </div>

      {moduleView === 'impact' ? (
        <OnPitchImpactScreen showOnlyActive={showOnlyActive} />
      ) : sortedRows.length === 0 ? (
        <div className="bg-white border border-dashed border-slate-300 rounded-xl p-12 text-center">
          <BarChart3 className="w-7 h-7 text-slate-400 mx-auto mb-2.5" />
          <h2 className="text-[16px] font-bold text-slate-900 mb-1">Aún no hay datos</h2>
          <p className="text-[12.5px] text-slate-500 max-w-md mx-auto">
            Juega y finaliza partidos para que el sistema empiece a procesar y acumular las estadísticas de tu plantilla.
          </p>
        </div>
      ) : (
        <IndividualStatsTable
          sortedRows={sortedRows} statsConfig={statsConfig} playerLookup={playerLookup}
          sortKey={sortKey} sortDesc={sortDesc} onSort={handleSort} onSelectPlayer={setSelectedPlayerModalId}
        />
      )}

      <IndividualStatsModals
        isColumnsModalOpen={isColumnsModalOpen} onCloseColumnsModal={() => setIsColumnsModalOpen(false)}
        selectedPlayer={selectedPlayer} selectedPlayerMeta={selectedPlayerModalId ? playerLookup.get(selectedPlayerModalId) : undefined}
        onClosePlayerModal={() => setSelectedPlayerModalId(null)}
      />
    </div>
  );
}

export const TeamPerformance = PlayerStatistics;
