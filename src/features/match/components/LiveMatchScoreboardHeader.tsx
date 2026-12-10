import React from 'react';
import { Pause, Pencil, Play } from 'lucide-react';
import { formatMatchClock } from '../domain/liveMatchUtils';
import type { LiveMatchConfig } from '../hooks/useLiveMatchController';

interface LiveMatchScoreboardHeaderProps {
  matchConfig: LiveMatchConfig;
  score: { home: number; away: number };
  period: '1st_half' | 'halftime' | '2nd_half' | 'finished';
  displayTime: number;
  isRunning: boolean;
  onToggleTimer: () => void;
  onPeriodTransition: () => void;
  onOpenBoard: () => void;
}

export const LiveMatchScoreboardHeader: React.FC<LiveMatchScoreboardHeaderProps> = ({
  matchConfig,
  score,
  period,
  displayTime,
  isRunning,
  onToggleTimer,
  onPeriodTransition,
  onOpenBoard,
}) => {
  return (
    <div className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 py-2.5 sm:py-3 flex flex-col items-center shrink-0 shadow-xs">
      <div className="text-slate-500 font-semibold text-[11px] sm:text-xs mb-1.5 text-center">
        AM Manager <span className="mx-2 text-slate-300">|</span> {matchConfig.type}
      </div>

      <div className="flex justify-between items-center w-full max-w-md mx-auto mb-2">
        <div className="flex flex-col items-center flex-1 min-w-0">
          <span className="text-[11px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider mb-0.5 truncate max-w-[130px]">
            {matchConfig.condition === 'Local' ? matchConfig.myTeamName : matchConfig.opponent}
          </span>
          <span className="text-3xl sm:text-4xl font-bold font-mono tabular-nums text-slate-900">{score.home}</span>
        </div>
        <div className="text-slate-300 text-2xl font-bold px-3">-</div>
        <div className="flex flex-col items-center flex-1 min-w-0">
          <span className="text-[11px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider mb-0.5 truncate max-w-[130px]">
            {matchConfig.condition === 'Local' ? matchConfig.opponent : matchConfig.myTeamName}
          </span>
          <span className="text-3xl sm:text-4xl font-bold font-mono tabular-nums text-slate-900">{score.away}</span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 w-full max-w-lg mx-auto">
        <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-700 bg-slate-100 px-2.5 py-1 rounded-md border border-slate-200 shrink-0">
          {period === '1st_half' && '1ª Parte'}
          {period === 'halftime' && 'Descanso'}
          {period === '2nd_half' && '2ª Parte'}
          {period === 'finished' && 'Finalizado'}
        </span>

        <div className="flex items-center gap-2 shrink-0">
          <div className="text-xl sm:text-2xl font-mono tabular-nums font-bold text-slate-900 bg-slate-50 px-3.5 py-0.5 sm:py-1 rounded-md border border-slate-200">
            {formatMatchClock(displayTime)}
          </div>
          <button
            type="button"
            onClick={onToggleTimer}
            className={`w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-md transition-all cursor-pointer ${
              isRunning ? 'bg-slate-200 text-slate-900 hover:bg-slate-300' : 'bg-[#059669] text-white hover:bg-[#047857] shadow-xs'
            }`}
            title={isRunning ? 'Pausar cronómetro' : 'Iniciar cronómetro'}
          >
            {isRunning ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
          </button>
        </div>

        {period === '1st_half' && (
          <button type="button" onClick={onPeriodTransition} className="h-8 sm:h-9 px-3.5 bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-bold rounded-md transition-all flex items-center gap-1.5 cursor-pointer shadow-xs shrink-0">
            Pitar Descanso
          </button>
        )}
        {period === 'halftime' && (
          <button type="button" onClick={onPeriodTransition} className="h-8 sm:h-9 px-3.5 bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-bold rounded-md transition-all flex items-center gap-1.5 cursor-pointer shadow-xs shrink-0">
            Iniciar 2ª Parte
          </button>
        )}
        {period === '2nd_half' && (
          <button type="button" onClick={onPeriodTransition} className="h-8 sm:h-9 px-3.5 bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-bold rounded-md transition-all flex items-center gap-1.5 cursor-pointer shadow-xs shrink-0">
            Finalizar Partido
          </button>
        )}
        <button
          type="button"
          onClick={onOpenBoard}
          className="h-8 sm:h-9 px-3 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-[#059669] text-xs font-bold rounded-md transition-all flex items-center gap-1.5 cursor-pointer shrink-0"
          title="Abrir Pizarra Táctica con Lápiz a mano alzada"
        >
          <Pencil className="w-3.5 h-3.5" />
          <span>Pizarra</span>
        </button>
      </div>
    </div>
  );
};
