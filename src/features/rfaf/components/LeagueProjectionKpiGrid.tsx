import React from 'react';
import { Calculator, ShieldCheck, Target, TrendingUp } from 'lucide-react';
import { LeagueProjectionSummary } from '../services/leagueProjectionService';

interface LeagueProjectionKpiGridProps {
  projection: LeagueProjectionSummary;
}

export const LeagueProjectionKpiGrid: React.FC<LeagueProjectionKpiGridProps> = ({
  projection,
}) => {
  const { myTeam } = projection;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
      <div className="bg-white border border-slate-200 rounded-xl p-4">
        <div className="flex items-center justify-between text-[11px] font-medium text-slate-500 uppercase tracking-wide">
          <span>Proyección Equipo</span>
          <TrendingUp className="w-4 h-4 text-[#059669]" />
        </div>
        <div className="mt-1.5 flex items-baseline gap-2">
          <span className="text-[22px] font-bold font-mono tabular-nums text-slate-900">
            {myTeam ? `${myTeam.projectedPoints} pts` : '—'}
          </span>
          {myTeam && (
            <span className="text-[12px] font-mono tabular-nums font-semibold text-[#059669]">
              ({myTeam.projectedRank}º proy.)
            </span>
          )}
        </div>
        <p className="text-[11px] text-slate-500 mt-1">
          {myTeam
            ? `Ahora ${myTeam.currentPoints} pts · ${myTeam.remaining} jornadas rest.`
            : 'Club no localizado en tabla'}
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4">
        <div className="flex items-center justify-between text-[11px] font-medium text-slate-500 uppercase tracking-wide">
          <span>Salvación Estimada</span>
          <ShieldCheck className="w-4 h-4 text-sky-600" />
        </div>
        <div className="mt-1.5 text-[22px] font-bold font-mono tabular-nums text-slate-900">
          {projection.safetyCutoffPoints !== null
            ? `${projection.safetyCutoffPoints} pts`
            : 'Sin descenso'}
        </div>
        <p className="text-[11px] text-slate-500 mt-1 truncate">
          {projection.safetyTeamName
            ? `1 pt por encima de ${projection.safetyTeamName}`
            : 'Configura plazas de descenso para estimar'}
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4">
        <div className="flex items-center justify-between text-[11px] font-medium text-slate-500 uppercase tracking-wide">
          <span>{projection.targetObjectiveLabel}</span>
          <Target className="w-4 h-4 text-emerald-600" />
        </div>
        <div className="mt-1.5 text-[22px] font-bold font-mono tabular-nums text-slate-900">
          {projection.targetCutoffPoints !== null
            ? `${projection.targetCutoffPoints} pts`
            : '—'}
        </div>
        <p className="text-[11px] text-slate-500 mt-1">
          Proyección de corte sobre {projection.totalMatches} jornadas
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4">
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
