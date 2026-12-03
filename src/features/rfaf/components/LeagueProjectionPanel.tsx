import React, { useMemo } from 'react';
import { Flame, Info, RefreshCw } from 'lucide-react';
import { FedMatchDayItem, FedStandingRow } from '../../../types';
import { computeLeagueProjection, getZoneMeta, StandingsZoneConfig } from '../services/leagueProjectionService';
import { LeagueProjectionKpiGrid } from './LeagueProjectionKpiGrid';

interface LeagueProjectionPanelProps {
  standings: FedStandingRow[];
  myClubName: string;
  zones: StandingsZoneConfig;
  groupMatches?: FedMatchDayItem[];
  seasonPlan?: Record<string, any>;
  teamId?: string;
  onInspectClub?: (clubName: string) => void;
  onTriggerSync?: () => void;
}

const formBadgeClass = (res: 'V' | 'E' | 'D') =>
  res === 'V'
    ? 'bg-emerald-500/15 text-emerald-700 border-emerald-500/30'
    : res === 'E'
    ? 'bg-amber-500/15 text-amber-700 border-amber-500/30'
    : 'bg-red-500/15 text-red-700 border-red-500/30';

const sosClass = (sos: 'Favorable' | 'Media' | 'Exigente') =>
  sos === 'Favorable'
    ? 'bg-emerald-50 text-[#059669] border-emerald-200'
    : sos === 'Exigente'
    ? 'bg-rose-50 text-rose-700 border-rose-200'
    : 'bg-slate-100 text-slate-600 border-slate-200';

export const LeagueProjectionPanel: React.FC<LeagueProjectionPanelProps> = ({
  standings,
  myClubName,
  zones,
  groupMatches = [],
  seasonPlan,
  teamId,
  onInspectClub,
  onTriggerSync,
}) => {
  const projection = useMemo(
    () => computeLeagueProjection({ standings, myClubName, zones, groupMatches, seasonPlan, teamId }),
    [standings, myClubName, zones, groupMatches, seasonPlan, teamId],
  );

  if (standings.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-[13px] text-slate-600">
        Sincroniza la clasificación oficial para generar la simulación partido a partido.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <LeagueProjectionKpiGrid projection={projection} />

      {!projection.usedFullGroupCalendar && (
        <div className="px-4 py-3 rounded-xl bg-sky-50 border border-sky-200 flex flex-wrap items-center justify-between gap-2 text-[12px] text-sky-900">
          <span>
            Simulación calculada con el reparto actual Casa/Fuera. Pulsa «Actualizar» para incorporar los cruces reales pendientes de los {standings.length} clubes y su racha exacta en casa.
          </span>
          {onTriggerSync && (
            <button type="button" onClick={onTriggerSync} className="h-8 px-3 rounded-lg bg-[#059669] hover:bg-emerald-700 text-white text-[11.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer">
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Cargar calendario del grupo</span>
            </button>
          )}
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-[13px] font-semibold text-slate-900">
            Proyección Dixon-Coles & Monte Carlo ({projection.simulationRuns} simulaciones)
          </h3>
          <span className="text-[11px] text-slate-500">Fuerza Local/Visitante + racha en casa + calendario restante</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[10.5px] font-semibold uppercase text-slate-500">
                <th className="py-2.5 px-3">Proy.</th>
                <th className="py-2.5 px-3">Equipo</th>
                <th className="py-2.5 px-2 text-center">PTS</th>
                <th className="py-2.5 px-2 text-center">Rest. (C·F)</th>
                <th className="py-2.5 px-2.5 text-center">Racha / Casa</th>
                <th className="py-2.5 px-2 text-center">Calendario</th>
                <th className="py-2.5 px-2 text-center">% Alta</th>
                <th className="py-2.5 px-2 text-center">% Desc.</th>
                <th className="py-2.5 px-3 text-center">PTS Proy.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[12px]">
              {projection.rows.map(row => {
                const zone = getZoneMeta(row.projectedRank, projection.teamsCount, zones);
                const rankDiff = row.currentRank - row.projectedRank;
                return (
                  <tr key={row.equipo} className={`transition-colors ${row.isMyTeam ? 'bg-emerald-50/80 hover:bg-emerald-50' : 'hover:bg-slate-50'}`}>
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-2">
                        <span className={`w-1.5 h-5 rounded-full ${zone.bar}`} title={zone.label} />
                        <span className="font-mono tabular-nums font-semibold text-slate-900">{row.projectedRank}º</span>
                        {rankDiff !== 0 && (
                          <span className={`text-[10px] font-mono tabular-nums font-semibold ${rankDiff > 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                            {rankDiff > 0 ? `+${rankDiff}` : rankDiff}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-2.5 px-3">
                      {!row.isMyTeam && onInspectClub ? (
                        <button type="button" onClick={() => onInspectClub(row.equipo)} className="font-medium text-slate-900 hover:text-[#059669] hover:underline text-left cursor-pointer">
                          {row.equipo}
                        </button>
                      ) : (
                        <span className={row.isMyTeam ? 'font-bold text-[#059669]' : 'font-medium text-slate-800'}>{row.equipo}</span>
                      )}
                    </td>
                    <td className="py-2.5 px-2 text-center font-mono tabular-nums font-semibold text-slate-800">{row.currentPoints}</td>
                    <td className="py-2.5 px-2 text-center font-mono tabular-nums text-[11px] text-slate-600">{row.remainingHome}C · {row.remainingAway}F</td>
                    <td className="py-2.5 px-2.5">
                      <div className="flex items-center justify-center gap-1.5">
                        {row.homeWinStreak >= 2 && (
                          <span title={`${row.homeWinStreak} victorias seguidas en casa`} className="px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-700 font-mono text-[9.5px] font-bold inline-flex items-center gap-0.5">
                            <Flame className="w-2.5 h-2.5" />
                            {row.homeWinStreak}C
                          </span>
                        )}
                        {row.recent5.length > 0 ? (
                          <div className="flex items-center gap-0.5">
                            {row.recent5.map((ch, idx) => (
                              <span key={idx} className={`w-4 h-4 rounded border text-[9px] font-mono font-bold flex items-center justify-center ${formBadgeClass(ch)}`}>{ch}</span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400 font-mono">—</span>
                        )}
                      </div>
                    </td>
                    <td className="py-2.5 px-2 text-center">
                      <span className={`px-2 py-0.5 rounded border text-[10px] font-semibold ${sosClass(row.sosLabel)}`}>{row.sosLabel}</span>
                    </td>
                    <td className="py-2.5 px-2 text-center font-mono tabular-nums text-[#059669] font-semibold">{row.topZonePct.toFixed(0)}%</td>
                    <td className="py-2.5 px-2 text-center font-mono tabular-nums text-red-600 font-semibold">{row.relegationPct.toFixed(0)}%</td>
                    <td className="py-2.5 px-3 text-center">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 font-mono tabular-nums font-bold text-slate-900">
                        {row.projectedPointsExact.toFixed(1)}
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
            Modelo bivariante de Poisson (Dixon-Coles) calibrado con ataque y defensa propios en Casa y Fuera (suavizado bayesiano), racha de victorias como local, forma reciente ponderada y {projection.simulationRuns} simulaciones Monte Carlo sobre los cruces pendientes.
          </span>
        </div>
      </div>
    </div>
  );
};
