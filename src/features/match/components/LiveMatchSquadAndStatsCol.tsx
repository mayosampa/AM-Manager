import React from 'react';
import { ArrowRightLeft, BarChart2, Minus, Plus, Users } from 'lucide-react';
import type { EventType, MatchEvent, MatchTeamStats, Player, TeamSideStats } from '../../../types';
import { getShortPlayerName } from '../domain/liveMatchUtils';
import type { LiveMatchConfig } from '../hooks/useLiveMatchController';

interface LiveMatchSquadAndStatsColProps {
  onField: Player[];
  availableBench: Player[];
  events: MatchEvent[];
  teamStats: MatchTeamStats;
  statMetrics: Record<string, boolean>;
  matchConfig: LiveMatchConfig;
  pendingEvent: EventType | null;
  subStep: 'out' | 'in';
  goalFlow: { step: 'scorer' | 'question' | 'assister'; scorerId?: string } | null;
  onAssignPlayer: (playerId: string) => void;
  onAdjustStat: (side: 'myTeam' | 'rival', key: keyof Omit<TeamSideStats, 'possession'>, delta: number) => void;
  onUpdatePossession: (myPct: number) => void;
}

export const LiveMatchSquadAndStatsCol: React.FC<LiveMatchSquadAndStatsColProps> = ({
  onField, availableBench, events, teamStats, statMetrics, matchConfig, pendingEvent, subStep, goalFlow,
  onAssignPlayer, onAdjustStat, onUpdatePossession,
}) => {
  const statRows: Array<{ key: keyof Omit<TeamSideStats, 'possession'>; label: string }> = [
    ...(statMetrics.shotsOnTarget !== false ? [{ key: 'shotsOnTarget' as const, label: 'Tiros puerta' }] : []),
    ...(statMetrics.shotsOffTarget !== false ? [{ key: 'shotsOffTarget' as const, label: 'Tiros fuera' }] : []),
    ...(statMetrics.corners !== false ? [{ key: 'corners' as const, label: 'Córners' }] : []),
    ...(statMetrics.fouls !== false ? [{ key: 'fouls' as const, label: 'Faltas' }] : []),
    ...(statMetrics.offsides !== false ? [{ key: 'offsides' as const, label: 'Fueras j.' }] : []),
    ...(statMetrics.cards !== false ? [{ key: 'yellowCards' as const, label: 'Amarillas' }, { key: 'redCards' as const, label: 'Rojas' }] : []),
  ];

  return (
    <div className="col-span-12 lg:col-span-3 flex flex-col gap-3.5 min-w-0">
      <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-col shadow-xs">
        <div className="flex items-center justify-between mb-2.5">
          <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-[#059669]" /> En el Campo
          </h2>
          <span className="text-[11px] font-mono font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200 tabular-nums">
            {onField.length} jug.
          </span>
        </div>
        <div className="grid grid-cols-4 sm:grid-cols-5 lg:grid-cols-3 gap-1.5">
          {onField.map(p => {
            const isActionable = Boolean(pendingEvent || goalFlow?.step === 'scorer' || goalFlow?.step === 'assister');
            const isSubOut = pendingEvent === 'sub' && subStep === 'out';
            const isSubIn = pendingEvent === 'sub' && subStep === 'in';
            const goals = events.filter(e => e.type === 'goal' && e.playerId === p.id).length;
            const yellows = events.filter(e => (e.type === 'yellow' || e.type === 'yellow_card') && e.playerId === p.id).length;
            const reds = events.filter(e => (e.type === 'red' || e.type === 'red_card') && e.playerId === p.id).length;

            return (
              <button
                key={p.id}
                type="button"
                onClick={() => { if (isActionable || isSubOut) onAssignPlayer(p.id); }}
                disabled={isSubIn}
                className={`relative flex items-center gap-1.5 py-1.5 px-2 rounded-lg border transition-all text-left select-none ${
                  isActionable || isSubOut
                    ? 'border-[#059669] bg-emerald-50 ring-2 ring-emerald-400/50 cursor-pointer'
                    : 'border-slate-200 bg-slate-50 hover:border-slate-300 cursor-pointer'
                } ${isSubIn ? 'opacity-35 cursor-not-allowed' : ''}`}
                title={`${p.number} - ${p.name}`}
              >
                <span className={`w-5 h-5 rounded-md flex items-center justify-center text-xs font-bold font-mono shrink-0 ${isActionable || isSubOut ? 'bg-[#059669] text-white' : 'bg-white border border-slate-200 text-slate-800'}`}>
                  {p.number}
                </span>
                <span className="text-[11px] font-semibold text-slate-900 truncate flex-1 leading-tight">{getShortPlayerName(p)}</span>
                <div className="flex items-center gap-0.5 shrink-0">
                  {goals > 0 && <span className="text-[9px] font-mono font-bold text-[#059669]">{goals}G</span>}
                  {yellows > 0 && <div className="w-1.5 h-2.5 bg-yellow-400 rounded-[1px]" title="Amarilla" />}
                  {reds > 0 && <div className="w-1.5 h-2.5 bg-red-500 rounded-[1px]" title="Roja" />}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {pendingEvent === 'sub' && subStep === 'in' && (
        <div className="bg-white border-2 border-blue-400 rounded-xl p-3 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-bold text-blue-700 uppercase tracking-wider flex items-center gap-1.5">
              <ArrowRightLeft className="w-3.5 h-3.5" /> Banquillo (¿Quién entra?)
            </h3>
            <span className="text-[11px] font-mono font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200 tabular-nums">{availableBench.length}</span>
          </div>
          <div className="grid grid-cols-4 sm:grid-cols-5 lg:grid-cols-3 gap-1.5">
            {availableBench.map(p => (
              <button key={p.id} type="button" onClick={() => onAssignPlayer(p.id)} className="flex items-center gap-1.5 py-1.5 px-2 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-left cursor-pointer">
                <span className="w-5 h-5 rounded-md bg-blue-600 text-white flex items-center justify-center font-bold font-mono text-xs shrink-0">{p.number}</span>
                <span className="text-[11px] font-bold text-slate-900 truncate flex-1">{getShortPlayerName(p)}</span>
              </button>
            ))}
            {availableBench.length === 0 && <p className="col-span-full text-center text-slate-400 text-xs italic py-2">Sin suplentes disponibles</p>}
          </div>
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-xs">
        <div className="flex items-center justify-between mb-2.5 pb-2 border-b border-slate-200">
          <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
            <BarChart2 className="w-3.5 h-3.5 text-[#059669]" /> Estadísticas
          </h3>
          <div className="flex items-center gap-1.5 text-[10px] font-bold">
            <span className="text-[#059669] truncate max-w-[68px]">{matchConfig.myTeamName}</span>
            <span className="text-slate-400">vs</span>
            <span className="text-slate-600 truncate max-w-[68px]">{matchConfig.opponent}</span>
          </div>
        </div>

        <div className="mb-2.5 bg-slate-50 border border-slate-200 rounded-lg p-2">
          <div className="flex items-center justify-between text-xs font-bold mb-1">
            <div className="flex items-center gap-1">
              <button type="button" onClick={() => onUpdatePossession((teamStats.myTeam.possession ?? 50) - 5)} className="w-5 h-5 rounded bg-white border border-slate-200 text-slate-600 flex items-center justify-center cursor-pointer"><Minus className="w-3 h-3" /></button>
              <span className="text-[#059669] font-mono text-[11px] font-bold tabular-nums">{teamStats.myTeam.possession ?? 50}%</span>
              <button type="button" onClick={() => onUpdatePossession((teamStats.myTeam.possession ?? 50) + 5)} className="w-5 h-5 rounded bg-white border border-slate-200 text-slate-600 flex items-center justify-center cursor-pointer"><Plus className="w-3 h-3" /></button>
            </div>
            <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500">Posesión</span>
            <span className="text-slate-700 font-mono text-[11px] font-bold tabular-nums">{teamStats.rival.possession ?? 50}%</span>
          </div>
          <input type="range" min={0} max={100} value={teamStats.myTeam.possession ?? 50} onChange={e => onUpdatePossession(Number(e.target.value))} className="w-full h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-[#059669]" />
        </div>

        <div className="space-y-1">
          {statRows.map(({ key, label }) => (
            <div key={key} className="grid grid-cols-[auto_1fr_auto] items-center gap-1.5 bg-slate-50 border border-slate-200/80 rounded-md px-2 py-1">
              <div className="flex items-center gap-1">
                <button type="button" onClick={() => onAdjustStat('myTeam', key, -1)} className="w-5 h-5 rounded bg-white border border-slate-200 text-slate-600 flex items-center justify-center cursor-pointer"><Minus className="w-2.5 h-2.5" /></button>
                <span className="font-mono font-bold text-xs text-[#059669] min-w-[16px] text-center tabular-nums">{teamStats.myTeam[key] ?? 0}</span>
                <button type="button" onClick={() => onAdjustStat('myTeam', key, 1)} className="w-5 h-5 rounded bg-emerald-50 border border-emerald-200 text-[#059669] flex items-center justify-center cursor-pointer"><Plus className="w-2.5 h-2.5" /></button>
              </div>
              <span className="text-[10px] font-semibold text-slate-600 text-center truncate">{label}</span>
              <div className="flex items-center justify-end gap-1">
                <button type="button" onClick={() => onAdjustStat('rival', key, -1)} className="w-5 h-5 rounded bg-white border border-slate-200 text-slate-600 flex items-center justify-center cursor-pointer"><Minus className="w-2.5 h-2.5" /></button>
                <span className="font-mono font-bold text-xs text-slate-800 min-w-[16px] text-center tabular-nums">{teamStats.rival[key] ?? 0}</span>
                <button type="button" onClick={() => onAdjustStat('rival', key, 1)} className="w-5 h-5 rounded bg-white border border-slate-200 text-slate-700 flex items-center justify-center cursor-pointer"><Plus className="w-2.5 h-2.5" /></button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
