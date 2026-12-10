import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BarChart3, Grid2X2, Link2, Loader2, Table2, Users } from 'lucide-react';
import { useTeam } from '../../../context/TeamContext';
import { db } from '../../../services/db';
import type { MatchRecord } from '../../../types';
import { deduplicateStandingsRows } from '../../../services/rfafConnectorService';
import {
  computeOnPitchImpact,
  type ImpactFilters,
} from '../domain/onPitchImpactCalculator';
import {
  exportOnPitchImpactExcel,
  exportOnPitchImpactPdf,
} from '../../../services/onPitchImpactExport';
import { ImpactContextFilterBar } from './ImpactContextFilterBar';
import { ImpactGeneralTable } from './ImpactGeneralTable';
import { ImpactScatterAndTop5 } from './ImpactScatterAndTop5';
import { ImpactByPositionGrid } from './ImpactByPositionGrid';
import { ImpactPairsPanel } from './ImpactPairsPanel';
import { resolvePerformanceStatsConfig } from '../domain/statsCatalog';

interface OnPitchImpactScreenProps {
  showOnlyActive: boolean;
}

type ImpactSubTab = 'general' | 'quadrant' | 'position' | 'pairs';

const SUB_TABS: Array<{ id: ImpactSubTab; label: string; icon: React.FC<{ className?: string }> }> = [
  { id: 'general', label: 'General', icon: Table2 },
  { id: 'quadrant', label: 'Mapa y Top 5', icon: Grid2X2 },
  { id: 'position', label: 'Por Posición', icon: Users },
  { id: 'pairs', label: 'Parejas / Sociedades', icon: Link2 },
];

export const OnPitchImpactScreen: React.FC<OnPitchImpactScreenProps> = ({ showOnlyActive }) => {
  const { activeTeam, teamSettings, statMetrics } = useTeam();
  const defaultMinMinutes = resolvePerformanceStatsConfig(
    teamSettings?.performanceStatsConfig,
    statMetrics
  ).defaultImpactMinMinutes;
  const [matches, setMatches] = useState<MatchRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeSubTab, setActiveSubTab] = useState<ImpactSubTab>('general');
  const [pairMinMinutes, setPairMinMinutes] = useState(defaultMinMinutes);
  const [exportingExcel, setExportingExcel] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [filters, setFilters] = useState<ImpactFilters>({
    matchType: 'all',
    venue: 'all',
    opponentTier: 'all',
    minMinutes: defaultMinMinutes,
  });
  const initializedTeamRef = useRef<string | null>(null);

  useEffect(() => {
    setFilters(prev => (prev.minMinutes === defaultMinMinutes ? prev : { ...prev, minMinutes: defaultMinMinutes }));
    setPairMinMinutes(defaultMinMinutes);
  }, [defaultMinMinutes]);

  useEffect(() => {
    let alive = true;
    if (!activeTeam?.id) {
      setMatches([]);
      return;
    }
    setLoading(true);
    db.getMatches(activeTeam.id)
      .then(list => {
        if (!alive) return;
        const safeList = list || [];
        setMatches(safeList);
        if (initializedTeamRef.current !== activeTeam.id) {
          initializedTeamRef.current = activeTeam.id;
          const hasLiga = safeList.some(m => (m.matchType || 'Liga') === 'Liga');
          setFilters(prev => ({ ...prev, matchType: hasLiga ? 'Liga' : 'all', opponentTier: 'all' }));
        }
      })
      .catch(() => {
        if (alive) setMatches([]);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [activeTeam?.id]);

  const standings = useMemo(
    () => deduplicateStandingsRows(teamSettings?.rfafLink?.standings),
    [teamSettings?.rfafLink?.standings]
  );

  const report = useMemo(() => {
    if (!activeTeam?.id) return null;
    return computeOnPitchImpact({
      players: activeTeam.players || [],
      matches,
      teamId: activeTeam.id,
      teamModality: activeTeam.modality,
      standings,
      filters,
      showOnlyActive,
    });
  }, [activeTeam?.id, activeTeam?.players, activeTeam?.modality, matches, standings, filters, showOnlyActive]);

  const handleExportExcel = async () => {
    if (!report || exportingExcel) return;
    setExportingExcel(true);
    try {
      await exportOnPitchImpactExcel({ report, filters, teamName: activeTeam?.name, pairMinMinutes });
    } finally {
      setExportingExcel(false);
    }
  };

  const handleExportPdf = async () => {
    if (!report || exportingPdf) return;
    setExportingPdf(true);
    try {
      await exportOnPitchImpactPdf({ report, filters, teamName: activeTeam?.name, teamShield: activeTeam?.crestUrl || teamSettings?.crestUrl, pairMinMinutes });
    } finally { setExportingPdf(false); }
  };

  if (loading && matches.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-12 flex items-center justify-center gap-2 text-slate-500 text-[13px]">
        <Loader2 className="w-4 h-4 animate-spin text-[#059669]" />
        <span>Calculando impacto por 90 minutos...</span>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <ImpactContextFilterBar
        filters={filters}
        hasStandings={standings.length > 0}
        validMatchesCount={report?.validMatchesCount ?? 0}
        totalCandidateMatches={report?.totalCandidateMatches ?? 0}
        exportingExcel={exportingExcel}
        exportingPdf={exportingPdf}
        onChangeFilters={setFilters}
        onExportExcel={() => void handleExportExcel()}
        onExportPdf={() => void handleExportPdf()}
      />

      <div className="flex flex-wrap items-center gap-1 bg-slate-100 border border-slate-200 p-1 rounded-xl w-fit">
        {SUB_TABS.map(tab => {
          const Icon = tab.icon;
          const active = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveSubTab(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                active ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${active ? 'text-[#059669]' : 'text-slate-400'}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {!report || report.validMatchesCount === 0 ? (
        <div className="bg-white border border-dashed border-slate-300 rounded-xl p-10 text-center space-y-1.5">
          <BarChart3 className="w-7 h-7 text-slate-400 mx-auto" />
          <h3 className="text-[14px] font-bold text-slate-900">Sin partidos con cronología completa en este filtro</h3>
          <p className="text-[12.5px] text-slate-500 max-w-lg mx-auto">
            El análisis por 90' requiere partidos con titulares y eventos de gol/sustitución con minuto registrado. Prueba a cambiar los filtros o registra tu próximo encuentro en Día de Partido.
          </p>
        </div>
      ) : (
        <>
          {activeSubTab === 'general' && <ImpactGeneralTable report={report} minMinutes={filters.minMinutes} />}
          {activeSubTab === 'quadrant' && <ImpactScatterAndTop5 report={report} minMinutes={filters.minMinutes} />}
          {activeSubTab === 'position' && <ImpactByPositionGrid byPosition={report.byPosition} minMinutes={filters.minMinutes} />}
          {activeSubTab === 'pairs' && <ImpactPairsPanel pairs={report.pairs} minSharedMinutes={pairMinMinutes} onChangeMinSharedMinutes={setPairMinMinutes} />}
        </>
      )}
    </div>
  );
};
