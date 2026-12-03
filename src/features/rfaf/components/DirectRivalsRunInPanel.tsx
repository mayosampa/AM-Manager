import React, { useMemo } from 'react';
import { Compass, RefreshCw } from 'lucide-react';
import { FedMatchDayItem, FedStandingRow } from '../../../types';
import {
  computeRunInComparison,
  RunInFixtureChip,
} from '../services/competitionAnalyticsService';

interface DirectRivalsRunInPanelProps {
  standings: FedStandingRow[];
  groupMatches: FedMatchDayItem[];
  seasonPlan?: Record<string, any>;
  myClubName: string;
  teamId?: string;
  onInspectClub?: (clubName: string) => void;
  onTriggerSync?: () => void;
}

const sosBadgeClass = (label: 'Favorable' | 'Media' | 'Exigente') => {
  if (label === 'Favorable') return 'bg-emerald-50 text-[#059669] border-emerald-200';
  if (label === 'Exigente') return 'bg-rose-50 text-rose-700 border-rose-200';
  return 'bg-slate-100 text-slate-700 border-slate-200';
};

const chipClass = (d: RunInFixtureChip['difficulty']) => {
  if (d === 'easy') return 'bg-emerald-50/90 border-emerald-200 text-emerald-900';
  if (d === 'hard') return 'bg-rose-50/90 border-rose-200 text-rose-900';
  return 'bg-slate-50 border-slate-200 text-slate-800';
};

export const DirectRivalsRunInPanel: React.FC<DirectRivalsRunInPanelProps> = ({
  standings,
  groupMatches,
  seasonPlan,
  myClubName,
  teamId,
  onInspectClub,
  onTriggerSync,
}) => {
  const { rows, hasFullGroupCalendar } = useMemo(
    () =>
      computeRunInComparison({
        standings,
        groupMatches,
        seasonPlan,
        myClubName,
        teamId,
        horizon: 6,
      }),
    [standings, groupMatches, seasonPlan, myClubName, teamId],
  );

  if (rows.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-6 text-center text-[13px] text-slate-500">
        Sincroniza la clasificación para comparar la recta final frente a rivales directos.
      </div>
    );
  }

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
      <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Compass className="w-4 h-4 text-[#059669]" />
          <h3 className="text-[13.5px] font-semibold text-slate-900">
            Comparador de Recta Final («Run-In» · Próximas 6 Jornadas)
          </h3>
        </div>
        <div className="flex items-center gap-2 text-[10.5px] text-slate-500">
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-emerald-500" /> Asequible
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-slate-400" /> Media
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-rose-500" /> Exigente
          </span>
        </div>
      </div>

      {!hasFullGroupCalendar && (
        <div className="px-4 py-2.5 bg-amber-50/70 border-b border-amber-200 flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-amber-900">
          <span>
            Pulsa «Actualizar Datos (1-Clic)» para desbloquear también las próximas 6 jornadas de tus rivales directos.
          </span>
          {onTriggerSync && (
            <button
              type="button"
              onClick={onTriggerSync}
              className="h-7 px-3 rounded-md bg-[#059669] hover:bg-emerald-700 text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Cargar calendario del grupo</span>
            </button>
          )}
        </div>
      )}

      <div className="divide-y divide-slate-100">
        {rows.map(team => (
          <div
            key={team.equipo}
            className={`p-4 flex flex-col lg:flex-row lg:items-center gap-3 ${
              team.isMyTeam ? 'bg-emerald-50/50' : ''
            }`}
          >
            <div className="lg:w-64 shrink-0">
              <div className="flex items-center gap-2">
                <span className="font-mono tabular-nums text-[12px] font-bold text-slate-500">
                  {team.posicion}º
                </span>
                {!team.isMyTeam && onInspectClub ? (
                  <button
                    type="button"
                    onClick={() => onInspectClub(team.equipo)}
                    className="font-semibold text-[13px] text-slate-900 hover:text-[#059669] hover:underline text-left cursor-pointer truncate"
                  >
                    {team.equipo}
                  </button>
                ) : (
                  <span className="font-bold text-[13px] text-[#059669] truncate">
                    {team.equipo}
                  </span>
                )}
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px]">
                <span className="font-mono tabular-nums font-semibold text-slate-700">
                  {team.puntos} pts
                </span>
                <span className="font-mono tabular-nums text-slate-500">
                  Restan {team.remainingHome}C · {team.remainingAway}F
                </span>
                {team.upcoming.length > 0 && (
                  <span className={`px-1.5 py-0.5 rounded border text-[10px] font-semibold ${sosBadgeClass(team.sosLabel)}`}>
                    {team.sosLabel}
                  </span>
                )}
              </div>
            </div>

            <div className="flex-1 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-1.5">
              {team.upcoming.length === 0 ? (
                <div className="col-span-full text-[11.5px] text-slate-400 italic py-2">
                  Pendiente de sincronizar cruces del grupo
                </div>
              ) : (
                team.upcoming.map(fx => (
                  <button
                    key={`${fx.jornada}_${fx.opponent}`}
                    type="button"
                    onClick={() => onInspectClub?.(fx.opponent)}
                    className={`p-2 rounded-lg border text-left transition-colors hover:brightness-95 cursor-pointer ${chipClass(fx.difficulty)}`}
                    title={`J${fx.jornada}: ${fx.isHome ? 'Casa' : 'Fuera'} vs ${fx.opponent}`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono tabular-nums opacity-80">
                      <span>J{fx.jornada}</span>
                      <span className="font-bold">{fx.isHome ? 'CASA' : 'FUERA'}</span>
                    </div>
                    <div className="mt-0.5 text-[11px] font-semibold truncate">
                      {fx.opponentRank ? `#${fx.opponentRank} ` : ''}
                      {fx.opponent}
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
