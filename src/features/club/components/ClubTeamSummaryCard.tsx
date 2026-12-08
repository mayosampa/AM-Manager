import React from 'react';
import { AlertTriangle, ArrowRight, Calendar, Shield, Trophy, Users } from 'lucide-react';
import type { ClubTeamOverview, CoachActivityStatus } from '../domain/clubAnalytics';

interface ClubTeamSummaryCardProps {
  team: ClubTeamOverview;
  onInspect: (team: ClubTeamOverview) => void;
}

const ACTIVITY_META: Record<CoachActivityStatus, { dot: string; text: string; pill: string }> = {
  active: {
    dot: 'bg-[#059669]',
    text: 'Activo',
    pill: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  stale: {
    dot: 'bg-amber-500',
    text: 'Inactivo >7d',
    pill: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  inactive: {
    dot: 'bg-slate-400',
    text: 'Sin registros',
    pill: 'bg-slate-100 text-slate-600 border-slate-200',
  },
};

export const ClubTeamSummaryCard: React.FC<ClubTeamSummaryCardProps> = ({ team, onInspect }) => {
  const act = ACTIVITY_META[team.activityStatus];
  const pct = team.attendance30dPct;
  const barColor =
    pct === null ? 'bg-slate-300' : pct >= 80 ? 'bg-[#059669]' : pct >= 50 ? 'bg-amber-500' : 'bg-red-500';
  const pctTextColor =
    pct === null ? 'text-slate-400' : pct >= 80 ? 'text-[#059669]' : pct >= 50 ? 'text-amber-700' : 'text-red-600';

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex flex-col justify-between gap-3.5 hover:border-emerald-300 transition-colors">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0">
              <Shield className="w-4 h-4 text-[#059669]" />
            </div>
            <div className="min-w-0">
              <h3 className="text-[14px] font-bold text-slate-900 truncate">{team.name}</h3>
              <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] text-slate-500">
                <span className="font-mono font-semibold">{team.modality}</span>
                {team.coachName && <span className="truncate">· {team.coachName}</span>}
              </div>
            </div>
          </div>

          <span
            title={team.lastActivityDate ? `Último registro: ${team.lastActivityDate}` : 'Sin actividad registrada'}
            className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border text-[10px] font-semibold shrink-0 ${act.pill}`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${act.dot}`} />
            {act.text}
          </span>
        </div>

        {team.leaguePosition !== null && team.leaguePoints !== null && (
          <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200/80 text-[11px]">
            <span className="inline-flex items-center gap-1.5 text-slate-600 font-medium truncate">
              <Trophy className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <span className="truncate">{team.competitionName || 'Clasificación'}</span>
            </span>
            <span className="font-mono tabular-nums font-bold text-slate-900 shrink-0">
              {team.leaguePosition}º · {team.leaguePoints} pts
            </span>
          </div>
        )}

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-slate-600 font-medium">Asistencia media (30d)</span>
            <span className={`font-mono tabular-nums font-bold ${pctTextColor}`}>
              {pct !== null ? `${pct}%` : 'Sin datos'}
            </span>
          </div>
          <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <div className={`h-full rounded-full transition-all ${barColor}`} style={{ width: `${pct ?? 0}%` }} />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 pt-1">
          <div className="bg-slate-50 rounded-md p-2 border border-slate-200/70">
            <div className="text-[10px] text-slate-500 flex items-center gap-1">
              <Users className="w-3 h-3 text-[#059669]" /> Disponibles
            </div>
            <div className="font-mono tabular-nums text-[14px] font-bold text-slate-900 mt-0.5">
              {team.availableCount}
              <span className="text-[11px] font-normal text-slate-400">/{team.playersCount}</span>
            </div>
          </div>

          <div className="bg-slate-50 rounded-md p-2 border border-slate-200/70">
            <div className="text-[10px] text-slate-500 flex items-center gap-1">
              <Calendar className="w-3 h-3 text-sky-600" /> Semana
            </div>
            <div className="font-mono tabular-nums text-[14px] font-bold text-slate-900 mt-0.5">
              {team.sessionsThisWeekCount}
              <span className="text-[10px] font-normal text-slate-500"> ses.</span>
            </div>
          </div>

          <div className="bg-slate-50 rounded-md p-2 border border-slate-200/70">
            <div className="text-[10px] text-slate-500">Apercibidos</div>
            <div className={`font-mono tabular-nums text-[14px] font-bold mt-0.5 ${team.warnedCount > 0 ? 'text-amber-700' : 'text-slate-900'}`}>
              {team.warnedCount}
            </div>
          </div>
        </div>

        {team.isShortSquad && (
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-medium">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            <span>
              Plantilla corta ({team.availableCount} disp. en {team.modality})
            </span>
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={() => onInspect(team)}
        className="w-full h-8 px-3 rounded-lg bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-200 text-slate-700 hover:text-[#059669] text-[12px] font-semibold flex items-center justify-between transition-colors cursor-pointer"
      >
        <span>Inspeccionar equipo</span>
        <ArrowRight className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
