import React from 'react';
import {
  AlertOctagon, AlertTriangle, ArrowRightLeft, CircleOff, Crosshair, Edit3, Flag, Goal, Handshake, Settings2, X,
} from 'lucide-react';
import type { EventType, MatchEvent, MatchTeamStats } from '../../../types';
import { getEventActionTitle } from '../domain/liveMatchUtils';

interface LiveMatchActionPadProps {
  condition: 'Local' | 'Visitante';
  score: { home: number; away: number };
  events: MatchEvent[];
  teamStats: MatchTeamStats;
  statMetrics: Record<string, boolean>;
  pendingEvent: EventType | null;
  teamSelectEvent: EventType | null;
  subStep: 'out' | 'in';
  goalFlow: { step: 'scorer' | 'question' | 'assister'; scorerId?: string } | null;
  onSelectEvent: (type: EventType) => void;
  onRivalGoal: () => void;
  onOpenOwnGoal: () => void;
  onAddNote: () => void;
  onCancelEvent: () => void;
  onGoalQuestion: (hasAssist: boolean) => void;
  onOpenMetricsModal: () => void;
}

export const LiveMatchActionPad: React.FC<LiveMatchActionPadProps> = ({
  condition, score, events, teamStats, statMetrics, pendingEvent, teamSelectEvent, subStep, goalFlow,
  onSelectEvent, onRivalGoal, onOpenOwnGoal, onAddNote, onCancelEvent, onGoalQuestion, onOpenMetricsModal,
}) => {
  const myGoals = condition === 'Local' ? score.home : score.away;
  const rivalGoals = condition === 'Local' ? score.away : score.home;
  const myStats = teamStats.myTeam;

  return (
    <div className="col-span-12 lg:col-span-6 flex flex-col min-w-0">
      <div className="flex items-center justify-between mb-2 gap-2">
        <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-[#059669]" /> Acciones de Partido
        </h2>
        <div className="flex items-center gap-1.5">
          <button type="button" onClick={onOpenMetricsModal} className="text-[11px] font-bold text-amber-700 hover:bg-amber-100 flex items-center gap-1 bg-amber-50 px-2.5 py-1 rounded-md border border-amber-200 cursor-pointer">
            <Settings2 className="w-3.5 h-3.5" /> <span>Configurar Métricas</span>
          </button>
          {(pendingEvent || goalFlow || teamSelectEvent) && (
            <button type="button" onClick={onCancelEvent} className="text-[11px] font-medium text-slate-700 flex items-center gap-1 bg-white px-2.5 py-1 rounded-md border border-slate-200 cursor-pointer">
              <X className="w-3.5 h-3.5" /> <span>Cancelar</span>
            </button>
          )}
        </div>
      </div>

      {(pendingEvent || goalFlow || teamSelectEvent) && (
        <div className="mb-2.5 p-3 bg-emerald-50 border-2 border-[#059669] rounded-xl flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-2.5 h-2.5 rounded-full bg-[#059669] animate-ping shrink-0" />
            <p className="text-slate-900 text-xs sm:text-sm font-bold truncate">
              {teamSelectEvent && `¿De qué equipo es: ${getEventActionTitle(teamSelectEvent)}?`}
              {goalFlow?.step === 'scorer' && 'Selecciona el GOLEADOR en el campo'}
              {goalFlow?.step === 'question' && '¿Hubo asistencia de gol?'}
              {goalFlow?.step === 'assister' && 'Selecciona el ASISTENTE'}
              {pendingEvent === 'assist' && 'Selecciona el ASISTENTE'}
              {pendingEvent === 'shot_on_target' && 'Tiro a Puerta — Selecciona jugador'}
              {pendingEvent === 'shot_off_target' && 'Tiro Fuera — Selecciona jugador'}
              {pendingEvent === 'foul' && 'Falta — Selecciona jugador'}
              {(pendingEvent === 'yellow' || pendingEvent === 'yellow_card') && 'Tarjeta Amarilla — Selecciona jugador'}
              {(pendingEvent === 'red' || pendingEvent === 'red_card') && 'Tarjeta Roja — Selecciona jugador'}
              {pendingEvent === 'sub' && (subStep === 'out' ? '¿Quién SALE del campo?' : '¿Quién ENTRA del banquillo?')}
            </p>
          </div>
          <button type="button" onClick={onCancelEvent} className="text-xs text-slate-600 hover:text-slate-900 px-2 py-1 rounded bg-white border border-slate-200 shrink-0 cursor-pointer">Cancelar</button>
        </div>
      )}

      {goalFlow?.step === 'question' && (
        <div className="mb-3 flex gap-2.5">
          <button type="button" onClick={() => onGoalQuestion(false)} className="flex-1 py-3 bg-white border border-slate-200 text-slate-900 text-xs sm:text-sm font-bold rounded-xl hover:bg-slate-50 cursor-pointer shadow-xs">Sin asistencia (Individual)</button>
          <button type="button" onClick={() => onGoalQuestion(true)} className="flex-1 py-3 bg-emerald-50 border border-emerald-300 text-[#059669] text-xs sm:text-sm font-bold rounded-xl hover:bg-emerald-100 cursor-pointer shadow-xs">Con asistencia</button>
        </div>
      )}

      <div className="grid grid-cols-3 gap-2 sm:gap-3 mb-2.5 sm:mb-3">
        <button type="button" onClick={() => onSelectEvent('goal')} className={`min-h-[72px] p-3 rounded-xl border transition-all flex flex-col justify-between cursor-pointer ${goalFlow ? 'bg-emerald-100 border-[#059669] ring-2 ring-emerald-400/50' : 'bg-emerald-50 border-emerald-200 hover:bg-emerald-100/80'}`}>
          <div className="flex items-center justify-between w-full">
            <Goal className="w-5 h-5 text-[#059669]" />
            <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-full bg-white text-[#059669] border border-emerald-200 tabular-nums">{myGoals}</span>
          </div>
          <span className="font-bold text-xs sm:text-sm text-emerald-900 text-left">Gol a Favor</span>
        </button>

        <button type="button" onClick={onRivalGoal} className="min-h-[72px] p-3 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100/80 transition-all flex flex-col justify-between cursor-pointer">
          <div className="flex items-center justify-between w-full">
            <Goal className="w-5 h-5 text-rose-600" />
            <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-full bg-white text-rose-700 border border-rose-200 tabular-nums">{rivalGoals}</span>
          </div>
          <span className="font-bold text-xs sm:text-sm text-rose-900 text-left">Gol Rival</span>
        </button>

        <button type="button" onClick={onOpenOwnGoal} className="min-h-[72px] p-3 rounded-xl border border-amber-200 bg-amber-50 hover:bg-amber-100/80 transition-all flex flex-col justify-between cursor-pointer">
          <div className="flex items-center justify-between w-full">
            <Goal className="w-5 h-5 text-amber-600" />
            <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-full bg-white text-amber-800 border border-amber-200">P.P.</span>
          </div>
          <span className="font-bold text-xs sm:text-sm text-amber-900 text-left">Gol (P.P.)</span>
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        {statMetrics.assists !== false && (
          <ActionTile icon={<Handshake className="w-5 h-5 text-slate-700" />} count={events.filter(e => e.type === 'assist').length} label="Asistencia" active={pendingEvent === 'assist'} onClick={() => onSelectEvent('assist')} />
        )}
        {statMetrics.shotsOnTarget !== false && (
          <ActionTile icon={<Crosshair className="w-5 h-5 text-cyan-600" />} count={myStats.shotsOnTarget ?? 0} label="Tiro a Puerta" active={pendingEvent === 'shot_on_target' || teamSelectEvent === 'shot_on_target'} onClick={() => onSelectEvent('shot_on_target')} />
        )}
        {statMetrics.shotsOffTarget !== false && (
          <ActionTile icon={<CircleOff className="w-5 h-5 text-slate-500" />} count={myStats.shotsOffTarget ?? 0} label="Tiro Fuera" active={pendingEvent === 'shot_off_target' || teamSelectEvent === 'shot_off_target'} onClick={() => onSelectEvent('shot_off_target')} />
        )}
        {statMetrics.corners !== false && (
          <ActionTile icon={<Flag className="w-5 h-5 text-[#059669]" />} count={myStats.corners ?? 0} label="Córner" active={pendingEvent === 'corner' || teamSelectEvent === 'corner'} onClick={() => onSelectEvent('corner')} />
        )}
        {statMetrics.fouls !== false && (
          <ActionTile icon={<AlertTriangle className="w-5 h-5 text-amber-600" />} count={myStats.fouls ?? 0} label="Falta" active={pendingEvent === 'foul' || teamSelectEvent === 'foul'} onClick={() => onSelectEvent('foul')} />
        )}
        {statMetrics.offsides !== false && (
          <ActionTile icon={<AlertOctagon className="w-5 h-5 text-orange-600" />} count={myStats.offsides ?? 0} label="Fuera de Juego" active={pendingEvent === 'offside' || teamSelectEvent === 'offside'} onClick={() => onSelectEvent('offside')} />
        )}
        {statMetrics.cards !== false && (
          <>
            <ActionTile icon={<div className="w-3.5 h-4.5 bg-yellow-400 rounded-sm border border-yellow-500" />} count={myStats.yellowCards ?? 0} label="Amarilla" active={pendingEvent === 'yellow' || pendingEvent === 'yellow_card' || teamSelectEvent === 'yellow_card'} onClick={() => onSelectEvent('yellow_card')} />
            <ActionTile icon={<div className="w-3.5 h-4.5 bg-red-500 rounded-sm border border-red-600" />} count={myStats.redCards ?? 0} label="Roja" active={pendingEvent === 'red' || pendingEvent === 'red_card' || teamSelectEvent === 'red_card'} onClick={() => onSelectEvent('red_card')} />
          </>
        )}
        <ActionTile icon={<ArrowRightLeft className="w-5 h-5 text-blue-600" />} count={events.filter(e => e.type === 'sub').length} label="Cambio" active={pendingEvent === 'sub'} onClick={() => onSelectEvent('sub')} />
        <button type="button" onClick={onAddNote} className="min-h-[68px] p-3 rounded-xl bg-white border border-slate-200 hover:border-purple-300 hover:bg-purple-50/40 transition-all flex flex-col justify-between cursor-pointer col-span-2 sm:col-span-3">
          <div className="flex items-center justify-between w-full">
            <Edit3 className="w-5 h-5 text-purple-600" />
            <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200 tabular-nums">{events.filter(e => e.type === 'note').length}</span>
          </div>
          <span className="font-bold text-purple-900 text-xs sm:text-sm text-left">Nota Rápida</span>
        </button>
      </div>
    </div>
  );
};

const ActionTile: React.FC<{ icon: React.ReactNode; count: number; label: string; active: boolean; onClick: () => void }> = ({
  icon, count, label, active, onClick,
}) => (
  <button type="button" onClick={onClick} className={`min-h-[68px] p-3 rounded-xl border transition-all flex flex-col justify-between cursor-pointer ${active ? 'bg-emerald-50 border-[#059669] ring-2 ring-emerald-400/40' : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50'}`}>
    <div className="flex items-center justify-between w-full">
      {icon}
      <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 tabular-nums">{count}</span>
    </div>
    <span className="font-bold text-slate-900 text-xs sm:text-sm text-left">{label}</span>
  </button>
);
