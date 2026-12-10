import React from 'react';
import { AlertTriangle, CheckCircle2, Clock, Users } from 'lucide-react';
import type { ClubTeamOverview } from '../domain/clubAnalytics';

interface ClubCoordinatorAlertsCardProps {
  teams: ClubTeamOverview[];
  onInspectTeam: (team: ClubTeamOverview) => void;
}

export const ClubCoordinatorAlertsCard: React.FC<ClubCoordinatorAlertsCardProps> = ({
  teams,
  onInspectTeam,
}) => {
  const shortSquadTeams = teams.filter(t => t.isShortSquad);
  const staleTeams = teams.filter(t => t.activityStatus === 'stale' || t.activityStatus === 'inactive');
  const totalAlerts = shortSquadTeams.length + staleTeams.length;

  if (teams.length === 0) return null;

  if (totalAlerts === 0) {
    return (
      <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl px-4 py-3 flex items-center gap-2.5 text-[12.5px] text-emerald-900">
        <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0" />
        <span>Todos los equipos del club tienen plantilla disponible suficiente y actividad reciente de cuerpo técnico.</span>
      </div>
    );
  }

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
      <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-600" />
          <h2 className="text-[13px] font-bold text-slate-900">
            Alertas de Dirección Deportiva ({totalAlerts})
          </h2>
        </div>
      </div>

      <div className="divide-y divide-slate-100">
        {shortSquadTeams.map(team => (
          <div key={`short-${team.id}`} className="px-4 py-2.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Users className="w-4 h-4 text-amber-600 shrink-0" />
              <div className="min-w-0 text-[12px]">
                <span className="font-semibold text-slate-900">{team.name}</span>
                <span className="text-slate-600">
                  {' '}
                  · Plantilla corta: <strong className="tabular-nums text-amber-700">{team.availableCount}</strong> disponibles ({team.modality})
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onInspectTeam(team)}
              className="shrink-0 text-[11.5px] font-semibold text-[#059669] hover:text-[#047857] cursor-pointer"
            >
              Inspeccionar
            </button>
          </div>
        ))}

        {staleTeams.map(team => (
          <div key={`stale-${team.id}`} className="px-4 py-2.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Clock className="w-4 h-4 text-slate-500 shrink-0" />
              <div className="min-w-0 text-[12px]">
                <span className="font-semibold text-slate-900">{team.name}</span>
                <span className="text-slate-600">
                  {team.activityStatus === 'inactive'
                    ? ' · Sin sesiones ni partidos registrados'
                    : ` · Sin registros recientes (último: ${team.lastActivityDate || '—'})`}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onInspectTeam(team)}
              className="shrink-0 text-[11.5px] font-semibold text-[#059669] hover:text-[#047857] cursor-pointer"
            >
              Revisar
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
