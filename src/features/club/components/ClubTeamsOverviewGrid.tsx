import React from 'react';
import { Calendar, Shield, Trophy, Users } from 'lucide-react';
import type { ClubTeamOverview } from '../services/clubService';

interface ClubTeamsOverviewGridProps {
  teams: ClubTeamOverview[];
}

export const ClubTeamsOverviewGrid: React.FC<ClubTeamsOverviewGridProps> = ({ teams }) => {
  if (teams.length === 0) {
    return (
      <div className="bg-white border border-dashed border-slate-300 rounded-xl p-8 text-center text-[13px] text-slate-500">
        No hay equipos vinculados todavía a este club. Cuando los entrenadores del club se unan o guarden equipos, aparecerán aquí en modo solo lectura.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {teams.map(team => (
        <div key={team.id} className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex flex-col gap-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0">
                <Shield className="w-4 h-4 text-[#059669]" />
              </div>
              <div className="min-w-0">
                <h3 className="text-[14px] font-bold text-slate-900 truncate">{team.name}</h3>
                <span className="font-mono text-[10.5px] text-slate-500">{team.modality}</span>
              </div>
            </div>
            <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-slate-600 text-[10px] font-mono uppercase">
              Solo lectura
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100">
            <div className="bg-slate-50 rounded-md p-2 border border-slate-200/70">
              <div className="text-[10px] text-slate-500 flex items-center gap-1">
                <Users className="w-3 h-3 text-[#059669]" /> Plantilla
              </div>
              <div className="font-mono tabular-nums text-[15px] font-bold text-slate-900 mt-0.5">
                {team.playersCount}
              </div>
              {(team.injuredCount > 0 || team.suspendedCount > 0) && (
                <div className="text-[9.5px] text-amber-700 font-mono">
                  {team.injuredCount} les · {team.suspendedCount} sanc
                </div>
              )}
            </div>

            <div className="bg-slate-50 rounded-md p-2 border border-slate-200/70">
              <div className="text-[10px] text-slate-500 flex items-center gap-1">
                <Trophy className="w-3 h-3 text-amber-600" /> Partidos
              </div>
              <div className="font-mono tabular-nums text-[15px] font-bold text-slate-900 mt-0.5">
                {team.matchesPlayed}
              </div>
              <div className="text-[9.5px] text-slate-600 font-mono tabular-nums">
                {team.wins}V·{team.draws}E·{team.losses}D
              </div>
            </div>

            <div className="bg-slate-50 rounded-md p-2 border border-slate-200/70">
              <div className="text-[10px] text-slate-500 flex items-center gap-1">
                <Calendar className="w-3 h-3 text-sky-600" /> Sesiones
              </div>
              <div className="font-mono tabular-nums text-[15px] font-bold text-slate-900 mt-0.5">
                {team.sessionsCount}
              </div>
              <div className="text-[9.5px] text-slate-500">planif.</div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};
