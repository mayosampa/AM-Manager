import React, { useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { FedMatchDayItem, FedStandingRow } from '../../../types';
import {
  computeFilteredStandings,
  StandingsFilterMode,
} from '../services/competitionAnalyticsService';
import {
  DEFAULT_STANDINGS_ZONES,
  getZoneMeta,
  StandingsZoneConfig,
} from '../services/leagueProjectionService';
import { StandingsTableRow } from './StandingsTableRow';

export { getZoneMeta };

interface StandingsTableCardProps {
  standings: FedStandingRow[];
  myClubName: string;
  zones?: StandingsZoneConfig;
  groupMatches?: FedMatchDayItem[];
  seasonPlan?: Record<string, any>;
  teamId?: string;
  onInspectClub?: (clubName: string) => void;
  onTriggerSync?: () => void;
}

const MODE_TABS: Array<{ id: StandingsFilterMode; label: string }> = [
  { id: 'general', label: 'General' },
  { id: 'home', label: 'Local' },
  { id: 'away', label: 'Visitante' },
  { id: 'form5', label: 'Últimas 5' },
];

export const StandingsTableCard: React.FC<StandingsTableCardProps> = ({
  standings,
  myClubName,
  zones = DEFAULT_STANDINGS_ZONES,
  groupMatches = [],
  seasonPlan,
  teamId,
  onInspectClub,
  onTriggerSync,
}) => {
  const [mode, setMode] = useState<StandingsFilterMode>('general');

  const { rows, hasModeData } = useMemo(
    () =>
      computeFilteredStandings({
        standings,
        groupMatches,
        mode,
        seasonPlan,
        myClubName,
        teamId,
      }),
    [standings, groupMatches, mode, seasonPlan, myClubName, teamId],
  );

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
      <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex p-1 bg-slate-100 border border-slate-200 rounded-lg gap-1">
          {MODE_TABS.map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setMode(tab.id)}
              className={`h-7 px-3 rounded-md text-[11.5px] font-semibold cursor-pointer transition-colors ${
                mode === tab.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <span className="text-[11px] text-slate-500">
          {mode === 'general'
            ? 'Pulsa un rival para abrir su Scouting'
            : mode === 'home'
            ? 'Rendimiento exclusivo como Local'
            : mode === 'away'
            ? 'Rendimiento exclusivo como Visitante'
            : 'Estado de forma en las últimas 5 jornadas'}
        </span>
      </div>

      {!hasModeData ? (
        <div className="p-8 text-center space-y-3">
          <p className="text-[13px] font-medium text-slate-700">
            Aún no hay datos de {mode === 'home' ? 'Local' : mode === 'away' ? 'Visitante' : 'Últimas 5'} para todo el grupo.
          </p>
          <p className="text-[11.5px] text-slate-500 max-w-md mx-auto">
            Pulsa actualizar para guardar el desglose Casa/Fuera y los resultados recientes de los {standings.length || 16} equipos.
          </p>
          {onTriggerSync && (
            <button
              type="button"
              onClick={onTriggerSync}
              className="h-8 px-3.5 rounded-lg bg-[#059669] hover:bg-emerald-700 text-white text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Sincronizar datos del grupo (1-Clic)</span>
            </button>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[740px] text-left border-collapse text-[12px] tabular-nums">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[10.5px] font-semibold uppercase tracking-wide text-slate-500">
                <th className="py-2.5 px-3">Pos</th>
                <th className="py-2.5 px-3">Equipo</th>
                <th className="py-2.5 px-2 text-center">PTS</th>
                <th className="py-2.5 px-2 text-center">PJ</th>
                <th className="py-2.5 px-2 text-center">V</th>
                <th className="py-2.5 px-2 text-center">E</th>
                <th className="py-2.5 px-2 text-center">D</th>
                <th className="py-2.5 px-2 text-center">GF</th>
                <th className="py-2.5 px-2 text-center">GC</th>
                <th className="py-2.5 px-2 text-center">DG</th>
                <th className="py-2.5 px-2.5 text-center">Racha</th>
                {mode === 'general' && <th className="py-2.5 px-2.5 text-center">GA Part.</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map(row => (
                <StandingsTableRow
                  key={`${row.posicion}_${row.equipo}`}
                  row={row}
                  totalRows={rows.length}
                  zones={zones}
                  mode={mode}
                  onInspectClub={onInspectClub}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
