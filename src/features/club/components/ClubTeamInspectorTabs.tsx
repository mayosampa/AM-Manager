import React from 'react';
import { Calendar, Home, Plane, Trophy } from 'lucide-react';
import type { ClubTeamOverview } from '../domain/clubAnalytics';

export type InspectorTabId = 'squad' | 'sessions' | 'matches' | 'competition';

interface ClubTeamInspectorTabsProps {
  team: ClubTeamOverview;
  activeTab: InspectorTabId;
}

const TONE_BADGE: Record<'emerald' | 'amber' | 'red' | 'slate', string> = {
  emerald: 'bg-emerald-50 border-emerald-200 text-emerald-700',
  amber: 'bg-amber-50 border-amber-200 text-amber-800',
  red: 'bg-red-50 border-red-200 text-red-700',
  slate: 'bg-slate-100 border-slate-200 text-slate-600',
};

const RESULT_BADGE: Record<string, string> = {
  Victoria: 'bg-emerald-50 border-emerald-200 text-emerald-700',
  Empate: 'bg-amber-50 border-amber-200 text-amber-700',
  Derrota: 'bg-red-50 border-red-200 text-red-700',
  Jugado: 'bg-slate-100 border-slate-200 text-slate-600',
};

export const ClubTeamInspectorTabs: React.FC<ClubTeamInspectorTabsProps> = ({ team, activeTab }) => {
  if (activeTab === 'squad') {
    return team.players.length === 0 ? (
      <p className="text-[12.5px] text-slate-500 py-8 text-center">Este equipo aún no tiene jugadores activos registrados.</p>
    ) : (
      <div className="overflow-x-auto border border-slate-200 rounded-lg">
        <table className="w-full text-left border-collapse text-[12px]">
          <thead className="bg-slate-50 text-[10.5px] uppercase text-slate-500 border-b border-slate-200">
            <tr>
              <th className="py-2 px-3 w-14">Dorsal</th>
              <th className="py-2 px-3">Jugador</th>
              <th className="py-2 px-3">Demarc.</th>
              <th className="py-2 px-3">Estado</th>
              <th className="py-2 px-3 text-right">Ciclo amarillas</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {team.players.map(p => (
              <tr key={p.id} className="hover:bg-slate-50/70">
                <td className="py-2 px-3 font-mono tabular-nums font-bold text-slate-700">{p.number ? `#${p.number}` : '—'}</td>
                <td className="py-2 px-3 font-semibold text-slate-900">
                  <div className="flex items-center gap-1.5">
                    <span>{p.name}</span>
                    {p.isJuvenil && (
                      <span className="px-1.5 py-0.5 rounded bg-sky-50 border border-sky-200 text-sky-700 font-mono text-[9.5px] font-bold">
                        JUV
                      </span>
                    )}
                  </div>
                </td>
                <td className="py-2 px-3 font-mono text-[11px] text-slate-600">{p.position}</td>
                <td className="py-2 px-3">
                  <span className={`inline-flex px-2 py-0.5 rounded-full border text-[10.5px] font-semibold ${TONE_BADGE[p.availabilityTone]}`}>
                    {p.availabilityLabel}
                  </span>
                </td>
                <td className="py-2 px-3 text-right font-mono tabular-nums">
                  <span className="text-slate-700 font-semibold">{p.cycleYellows}/{p.cycleLimit}</span>
                  {p.isWarned && (
                    <span className="ml-1.5 px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-800 font-sans text-[10px] font-semibold">
                      Apercibido
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (activeTab === 'sessions') {
    return team.recentSessions.length === 0 ? (
      <p className="text-[12.5px] text-slate-500 py-8 text-center">No hay sesiones registradas en el planificador de este equipo.</p>
    ) : (
      <div className="space-y-2.5">
        {team.recentSessions.map(s => (
          <div key={s.date} className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-mono tabular-nums text-[11.5px] font-bold text-slate-700 bg-white border border-slate-200 px-2 py-0.5 rounded">
                  {s.date}
                </span>
                <span className="text-[12.5px] font-bold text-slate-900">{s.title}</span>
              </div>
              <div className="font-mono tabular-nums text-[11px] text-slate-600">
                {s.tasksCount} tareas · <span className="text-[#059669] font-semibold">{s.presentCount} asist.</span> ·{' '}
                <span className={s.absentCount > 0 ? 'text-amber-700 font-semibold' : ''}>{s.absentCount} aus.</span>
              </div>
            </div>
            {s.taskTitles.length > 0 && <div className="text-[11px] text-slate-600 truncate">Tareas: {s.taskTitles.join(' · ')}</div>}
            {s.absentNames.length > 0 && <div className="text-[11px] text-amber-700">Ausencias: {s.absentNames.join(', ')}</div>}
          </div>
        ))}
      </div>
    );
  }

  if (activeTab === 'matches') {
    return team.recentMatches.length === 0 ? (
      <p className="text-[12.5px] text-slate-500 py-8 text-center">No hay actas ni partidos registrados en el historial.</p>
    ) : (
      <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
        {team.recentMatches.map(m => (
          <div key={m.id} className="px-3.5 py-2.5 bg-white flex flex-wrap items-center justify-between gap-2 text-[12px]">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="font-mono tabular-nums text-[11px] text-slate-500 shrink-0">{m.date}</span>
              <span className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-slate-600 text-[10px] font-mono">{m.matchType}</span>
              <span className="font-semibold text-slate-900 truncate">{m.condition === 'Local' ? 'vs' : '@'} {m.opponent}</span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="font-mono tabular-nums text-[13px] font-bold text-slate-900">{m.myScore} - {m.rivalScore}</span>
              <span className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold ${RESULT_BADGE[m.result] || RESULT_BADGE.Jugado}`}>{m.result}</span>
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
          <div className="text-[10.5px] font-semibold uppercase text-slate-500 flex items-center gap-1">
            <Trophy className="w-3.5 h-3.5 text-amber-600" /> Posición actual
          </div>
          <div className="font-mono tabular-nums text-[18px] font-bold text-slate-900 mt-1">
            {team.leaguePosition !== null ? `${team.leaguePosition}º · ${team.leaguePoints ?? 0} pts` : 'Sin vincular'}
          </div>
          {team.groupName && <div className="text-[11px] text-slate-500 mt-0.5 truncate">{team.groupName}</div>}
        </div>
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
          <div className="text-[10.5px] font-semibold uppercase text-slate-500">Balance</div>
          <div className="font-mono tabular-nums text-[14px] font-bold text-slate-900 mt-1">
            {team.leagueRecord
              ? `${team.leagueRecord.pg}V · ${team.leagueRecord.pe}E · ${team.leagueRecord.pp}D (${team.leagueRecord.gf}:${team.leagueRecord.gc})`
              : `${team.wins}V · ${team.draws}E · ${team.losses}D`}
          </div>
        </div>
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
          <div className="text-[10.5px] font-semibold uppercase text-slate-500">Racha (últ. 5)</div>
          <div className="flex items-center gap-1 mt-1.5">
            {team.leagueStreak.length === 0 ? (
              <span className="text-[11.5px] text-slate-400">Sin datos</span>
            ) : (
              team.leagueStreak.map((r, idx) => (
                <span key={idx} className={`w-6 h-6 rounded font-mono text-[11px] font-bold flex items-center justify-center border ${r === 'V' ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : r === 'E' ? 'bg-amber-50 border-amber-200 text-amber-700' : 'bg-red-50 border-red-200 text-red-700'}`}>
                  {r}
                </span>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-3.5 py-2 bg-slate-50 border-b border-slate-200 text-[11.5px] font-bold text-slate-700 flex items-center gap-1.5">
          <Calendar className="w-3.5 h-3.5 text-[#059669]" /> Próximos partidos del equipo
        </div>
        {team.upcomingMatches.length === 0 ? (
          <p className="text-[12px] text-slate-500 p-4 text-center">No hay próximos partidos cargados en el calendario.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {team.upcomingMatches.map(m => (
              <div key={m.id} className="px-3.5 py-2 flex items-center justify-between gap-2 text-[12px]">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-mono tabular-nums text-[11px] font-semibold text-slate-700">{m.date}</span>
                  <span className="font-mono tabular-nums text-[11px] text-slate-500">{m.time || 's/d'}</span>
                  <span className="inline-flex items-center gap-1 text-slate-600">
                    {m.condition === 'Local' ? <Home className="w-3 h-3 text-emerald-600" /> : <Plane className="w-3 h-3 text-sky-600" />}
                    {m.condition}
                  </span>
                  <span className="font-semibold text-slate-900 truncate">{m.opponent}</span>
                </div>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${m.hasClosedCallUp ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-amber-50 border-amber-200 text-amber-700'}`}>
                  {m.hasClosedCallUp ? 'Convocatoria cerrada' : 'Pendiente'}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
