import React from 'react';
import { Calculator, Percent, Target, TrendingUp } from 'lucide-react';
import { LeagueProjectionSummary } from '../services/leagueProjectionService';

interface LeagueProjectionKpiGridProps {
  projection: LeagueProjectionSummary;
}

export const LeagueProjectionKpiGrid: React.FC<LeagueProjectionKpiGridProps> = ({
  projection,
}) => {
  const { myTeam } = projection;
  const focusTop = myTeam ? myTeam.topZonePct >= myTeam.relegationPct : true;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
        <div className="flex items-center justify-between text-[11px] font-medium text-slate-500 uppercase tracking-wide">
          <span>Proyección Equipo</span>
          <TrendingUp className="w-4 h-4 text-[#059669]" />
        </div>
        <div className="mt-1.5 flex items-baseline gap-2">
          <span className="text-[22px] font-bold font-mono tabular-nums text-slate-900">
            {myTeam ? `${myTeam.projectedPointsExact.toFixed(1)} pts` : '—'}
          </span>
          {myTeam && (
            <span className="text-[12px] font-mono tabular-nums font-semibold text-[#059669]">
              ({myTeam.projectedRank}º proy.)
            </span>
          )}
        </div>
        <p className="text-[11px] text-slate-500 mt-1">
          {myTeam
            ? `Ahora ${myTeam.currentPoints} pts · Restan ${myTeam.remainingHome}C · ${myTeam.remainingAway}F`
            : 'Club no localizado en tabla'}
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
        <div className="flex items-center justify-between text-[11px] font-medium text-slate-500 uppercase tracking-wide">
          <span>{focusTop ? 'Prob. Zona Alta' : 'Prob. Permanencia'}</span>
          <Percent className="w-4 h-4 text-sky-600" />
        </div>
        <div className="mt-1.5 flex items-baseline gap-2">
          <span className={`text-[22px] font-bold font-mono tabular-nums ${focusTop ? 'text-[#059669]' : 'text-sky-700'}`}>
            {myTeam
              ? `${(focusTop ? myTeam.topZonePct : myTeam.safetyPct).toFixed(0)}%`
              : '—'}
          </span>
          {myTeam && (
            <span className="text-[11px] font-mono tabular-nums text-slate-500">
              ({projection.simulationRuns} sim.)
            </span>
          )}
        </div>
        <p className="text-[11px] text-slate-500 mt-1">
          {myTeam
            ? `Ascenso/PO: ${myTeam.topZonePct.toFixed(0)}% · Salvación: ${myTeam.safetyPct.toFixed(0)}%`
            : 'Simulación Monte Carlo'}
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
        <div className="flex items-center justify-between text-[11px] font-medium text-slate-500 uppercase tracking-wide">
          <span>{projection.targetObjectiveLabel}</span>
          <Target className="w-4 h-4 text-emerald-600" />
        </div>
        <div className="mt-1.5 flex items-baseline gap-2">
          <span className="text-[22px] font-bold font-mono tabular-nums text-slate-900">
            {projection.targetCutoffPoints !== null
              ? `${projection.targetCutoffPoints} pts`
              : '—'}
          </span>
          {projection.safetyCutoffPoints !== null &&
            projection.safetyCutoffPoints !== projection.targetCutoffPoints && (
              <span className="text-[11px] font-mono tabular-nums text-slate-500">
                (Salv: {projection.safetyCutoffPoints})
              </span>
            )}
        </div>
        <p className="text-[11px] text-slate-500 mt-1 truncate">
          {projection.safetyTeamName
            ? `Descenso marcado sobre ${projection.safetyTeamName}`
            : `Proyección sobre ${projection.totalMatches} jornadas`}
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
        <div className="flex items-center justify-between text-[11px] font-medium text-slate-500 uppercase tracking-wide">
          <span>Ritmo Necesario</span>
          <Calculator className="w-4 h-4 text-amber-600" />
        </div>
        <div className="mt-1.5 flex items-baseline gap-2">
          <span className="text-[22px] font-bold font-mono tabular-nums text-slate-900">
            {projection.neededPPPForTarget !== null
              ? `${projection.neededPPPForTarget.toFixed(2)} ppp`
              : '—'}
          </span>
          {projection.neededWinsForTarget !== null && (
            <span className="text-[12px] font-mono tabular-nums text-slate-600">
              (~{projection.neededWinsForTarget}V)
            </span>
          )}
        </div>
        <p className="text-[11px] text-slate-500 mt-1">
          {projection.neededPointsForTarget !== null
            ? `Faltan ${projection.neededPointsForTarget} pts para el corte`
            : 'Sin referencia activa'}
        </p>
      </div>
    </div>
  );
};
