import React from 'react';
import { ArrowRightLeft, Clock, Edit3, Trash2 } from 'lucide-react';
import type { MatchEvent, Player } from '../../../types';
import { formatMatchClock, getEventActionTitle, getShortPlayerName } from '../domain/liveMatchUtils';
import type { LiveMatchConfig } from '../hooks/useLiveMatchController';

interface LiveMatchTimelineColProps {
  events: MatchEvent[];
  allPlayers: Player[];
  matchConfig: LiveMatchConfig;
  onDeleteEvent: (id: string) => void;
}

export const LiveMatchTimelineCol: React.FC<LiveMatchTimelineColProps> = ({
  events,
  allPlayers,
  matchConfig,
  onDeleteEvent,
}) => {
  return (
    <div className="col-span-12 lg:col-span-3 flex flex-col h-80 lg:h-[calc(100vh-190px)] min-h-[320px] bg-white border border-slate-200 rounded-xl overflow-hidden shrink-0 shadow-xs">
      <div className="p-3 border-b border-slate-200 flex items-center justify-between">
        <h3 className="font-bold text-slate-900 uppercase tracking-wider text-xs flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5 text-slate-500" /> Timeline
        </h3>
        <span className="text-[11px] font-mono text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200 tabular-nums">
          {events.length} ev.
        </span>
      </div>

      <div className="p-2.5 flex-1 overflow-y-auto flex flex-col gap-1.5 custom-scrollbar">
        {events.length === 0 ? (
          <p className="text-center text-slate-400 text-xs italic mt-8">Esperando eventos...</p>
        ) : (
          events.map(ev => {
            const delBtn = (
              <button type="button" onClick={() => onDeleteEvent(ev.id)} className="absolute top-2 right-2 p-1 text-slate-400 hover:text-rose-600 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer" title="Deshacer evento">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            );

            if (ev.type === 'sub') {
              const pOut = allPlayers.find(x => x.id === ev.playerId);
              const pIn = allPlayers.find(x => x.id === ev.playerInId);
              return (
                <div key={ev.id} className="flex flex-col gap-1 bg-slate-50 p-2.5 rounded-md border border-slate-200 group relative">
                  <div className="flex items-center gap-2">
                    <span className="text-slate-700 font-mono font-bold text-xs min-w-[42px] tabular-nums">[{formatMatchClock(ev.time)}]</span>
                    <ArrowRightLeft className="w-3.5 h-3.5 text-blue-600" />
                    <span className="text-slate-900 font-semibold text-xs">Cambio</span>
                  </div>
                  <div className="text-slate-600 text-[10.5px] pl-[50px]">
                    Sale: <strong className="text-slate-900">({pOut?.number ?? '-'}) {getShortPlayerName(pOut)}</strong>
                    {' '}→ Entra: <strong className="text-slate-900">({pIn?.number ?? '-'}) {getShortPlayerName(pIn)}</strong>
                  </div>
                  {delBtn}
                </div>
              );
            }

            if (ev.type === 'period_end') {
              return (
                <div key={ev.id} className="flex items-center gap-2 bg-slate-100 p-2.5 rounded-md border border-slate-200 group relative">
                  <span className="text-slate-700 font-mono font-bold text-xs min-w-[42px] tabular-nums">[{formatMatchClock(ev.time)}]</span>
                  <span className="text-slate-900 font-bold text-xs">{ev.periodLabel || 'Fin de Parte'}</span>
                  {Boolean(ev.addedMinutes && ev.addedMinutes > 0) && (
                    <span className="text-slate-700 text-[10px] font-bold bg-white px-1.5 py-0.5 rounded-full border border-slate-200">+{ev.addedMinutes}&apos;</span>
                  )}
                  {delBtn}
                </div>
              );
            }

            if (ev.type === 'note') {
              return (
                <div key={ev.id} className="flex flex-col gap-1 bg-purple-50/50 p-2.5 rounded-md border border-purple-200 group relative">
                  <div className="flex items-center gap-2">
                    <span className="text-slate-700 font-mono font-bold text-xs min-w-[42px] tabular-nums">[{formatMatchClock(ev.time)}]</span>
                    <Edit3 className="w-3.5 h-3.5 text-purple-600" />
                    <span className="text-purple-700 font-semibold text-xs">Nota</span>
                  </div>
                  <div className="text-slate-600 text-[10.5px] pl-[50px] italic">&quot;{ev.notes}&quot;</div>
                  {delBtn}
                </div>
              );
            }

            const p = allPlayers.find(x => x.id === ev.playerId);
            if (ev.type === 'own_goal' || ev.isOwnGoal) {
              const isFavor = ev.ownGoalSide === 'favor';
              return (
                <div key={ev.id} className={`flex items-center gap-2 p-2.5 rounded-md border group relative ${isFavor ? 'bg-emerald-50 border-emerald-200' : 'bg-amber-50 border-amber-200'}`}>
                  <span className="text-amber-800 font-mono font-bold text-xs min-w-[42px] tabular-nums">[{formatMatchClock(ev.time)}]</span>
                  <div className="flex-1 flex items-center gap-1.5 flex-wrap text-xs">
                    <span className={`font-bold ${isFavor ? 'text-[#059669]' : 'text-amber-800'}`}>Gol (P.P.)</span>
                    <span className="text-slate-600">{isFavor ? `a Favor (${matchConfig.opponent})` : p ? `en Contra · (${p.number}) ${getShortPlayerName(p)}` : 'en Contra'}</span>
                  </div>
                  {delBtn}
                </div>
              );
            }

            if (ev.playerId === 'rival') {
              return (
                <div key={ev.id} className="flex items-center gap-2 bg-rose-50 p-2.5 rounded-md border border-rose-200 group relative">
                  <span className="text-rose-700 font-mono font-bold text-xs min-w-[42px] tabular-nums">[{formatMatchClock(ev.time)}]</span>
                  <span className="text-rose-800 font-medium text-xs flex-1">
                    {ev.type === 'goal' ? `Gol de ${matchConfig.opponent}` : `${getEventActionTitle(ev.type)} (${matchConfig.opponent})`}
                  </span>
                  {delBtn}
                </div>
              );
            }

            const actorLabel = p ? `(${p.number}) ${getShortPlayerName(p)}` : matchConfig.myTeamName;
            const assister = ev.type === 'goal' && ev.assistId ? allPlayers.find(x => x.id === ev.assistId) : undefined;
            const label = ev.type === 'goal' ? 'Gol' : ev.type === 'assist' ? 'Asist.' : getEventActionTitle(ev.type);

            return (
              <div key={ev.id} className="flex items-center gap-2 bg-slate-50 p-2.5 rounded-md border border-slate-200 group relative">
                <span className="text-slate-700 font-mono font-bold text-xs min-w-[42px] tabular-nums">[{formatMatchClock(ev.time)}]</span>
                <div className="flex-1 flex items-center flex-wrap gap-x-1.5 gap-y-0.5 text-xs">
                  <span className="font-semibold text-slate-900">{label}:</span>
                  <span className="text-slate-700">{actorLabel}</span>
                  {assister && <span className="text-slate-500 text-[10.5px]">(Asist. #{assister.number} {getShortPlayerName(assister)})</span>}
                </div>
                {delBtn}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
