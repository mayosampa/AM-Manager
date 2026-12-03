import React, { useMemo } from 'react';
import { Info } from 'lucide-react';
import { FedStandingRow } from '../../../types';
import {
  computeLeagueProjection,
  getZoneMeta,
  StandingsZoneConfig,
} from '../services/leagueProjectionService';
import { LeagueProjectionKpiGrid } from './LeagueProjectionKpiGrid';

interface LeagueProjectionPanelProps {
  standings: FedStandingRow[];
  myClubName: string;
  zones: StandingsZoneConfig;
  seasonPlan?: Record<string, any>;
  teamId?: string;
}

const formBadgeClass = (res: 'V' | 'E' | 'D') => {
  if (res === 'V') return 'bg-emerald-500/15 text-emerald-700 border-emerald-500/30';
  if (res === 'E') return 'bg-amber-500/15 text-amber-700 border-amber-500/30';
  return 'bg-red-500/15 text-red-700 border-red-500/30';
};

export const LeagueProjectionPanel: React.FC<LeagueProjectionPanelProps> = ({
  standings,
  myClubName,
  zones,
  seasonPlan,
  teamId,
}) => {
  const projection = useMemo(
    () =>
      computeLeagueProjection({
        standings,
        myClubName,
        zones,
        seasonPlan,
        teamId,
      }),
    [standings, myClubName, zones, seasonPlan, teamId],
  );

  if (standings.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-[13px] text-slate-600">
        Sincroniza la clasificación oficial para generar la proyección matemática de final de liga.
      </div>
    );
  }

  const hasAnyRecent5 = projection.rows.some(r => r.recent5PPP !== null);

  return (
    <div className="flex flex-col gap-4">
      <LeagueProjectionKpiGrid projection={projection} />

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-[13px] font-semibold text-slate-900">
            Tabla Proyectada a Final de Temporada ({projection.totalMatches} jornadas)
          </h3>
          <span className="text-[11px] text-slate-500">
            Ordenada por puntos proyectados y diferencia de goles
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase text-slate-500">
                <th className="py-2.5 px-3">Proy.</th>
                <th className="py-2.5 px-3">Equipo</th>
                <th className="py-2.5 px-2 text-center">PJ</th>
                <th className="py-2.5 px-2 text-center">PTS</th>
                <th className="py-2.5 px-2 text-center">PPP</th>
                <th className="py-2.5 px-2.5 text-center">Últ. 5</th>
                <th className="py-2.5 px-2 text-center">GF/PJ</th>
                <th className="py-2.5 px-2 text-center">GC/PJ</th>
                <th className="py-2.5 px-3 text-center">PTS Proy.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[12px]">
              {projection.rows.map(row => {
                const zone = getZoneMeta(row.projectedRank, projection.teamsCount, zones);
                const rankDiff = row.currentRank - row.projectedRank;
                return (
                  <tr
                    key={row.equipo}
                    className={`transition-colors ${
                      row.isMyTeam ? 'bg-emerald-50/80 hover:bg-emerald-50' : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-2">
                        <span className={`w-1.5 h-5 rounded-full ${zone.bar}`} title={zone.label} />
                        <span className="font-mono tabular-nums font-semibold text-slate-900">
                          {row.projectedRank}º
                        </span>
                        {rankDiff !== 0 && (
                          <span
                            className={`text-[10px] font-mono tabular-nums font-semibold ${
                              rankDiff > 0 ? 'text-emerald-600' : 'text-red-500'
                            }`}
                          >
                            {rankDiff > 0 ? `+${rankDiff}` : rankDiff}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-2">
                        <span className={row.isMyTeam ? 'font-bold text-slate-900' : 'font-medium text-slate-800'}>
                          {row.equipo}
                        </span>
                        {row.isMyTeam && (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-100 border border-emerald-300 text-[10px] font-semibold text-[#059669]">
                            Tu equipo
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-2.5 px-2 text-center font-mono tabular-nums text-slate-600">{row.pj}</td>
                    <td className="py-2.5 px-2 text-center font-mono tabular-nums font-semibold text-slate-800">{row.currentPoints}</td>
                    <td className="py-2.5 px-2 text-center font-mono tabular-nums text-slate-600">
                      {row.effectivePPP.toFixed(2)}
                    </td>
                    <td className="py-2.5 px-2.5">
                      {row.recent5.length > 0 ? (
                        <div className="flex items-center justify-center gap-1">
                          {row.recent5.map((ch, idx) => (
                            <span
                              key={idx}
                              className={`w-4 h-4 rounded border text-[9px] font-mono font-bold flex items-center justify-center ${formBadgeClass(ch)}`}
                            >
                              {ch}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="block text-center text-[11px] text-slate-400 font-mono">—</span>
                      )}
                    </td>
                    <td className="py-2.5 px-2 text-center font-mono tabular-nums text-emerald-700">
                      {row.gfPerGame.toFixed(2)}
                    </td>
                    <td className="py-2.5 px-2 text-center font-mono tabular-nums text-red-600">
                      {row.gcPerGame.toFixed(2)}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 font-mono tabular-nums font-bold text-slate-900">
                        {row.projectedPoints}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 flex items-start gap-2 text-[11px] text-slate-500">
          <Info className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
          <span>
            Estimación matemática basada en ritmo de puntos por partido (
            {hasAnyRecent5
              ? '70% media de temporada + 30% últimos 5 partidos cuando hay al menos 3 resultados recientes'
              : 'media acumulada de temporada'}
            ). No sustituye posibles empates directos (golaverage particular) ni sanciones federativas.
          </span>
        </div>
      </div>
    </div>
  );
};
