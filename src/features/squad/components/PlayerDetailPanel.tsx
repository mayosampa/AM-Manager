import React from 'react';
import { Activity, Archive, Edit2, Trash2 } from 'lucide-react';
import type { Player, PlayerDisciplineState } from '../../../types';
import { isCallable } from '../domain/availability';
import { getPlayerLine } from '../domain/positions';
import { formatAge } from '../domain/age';
import { PlayerDisciplineCard } from '../../discipline/components/PlayerDisciplineCard';
import type { PlayerDisciplineSummary } from '../../discipline/domain/disciplineCalculator';
import { PlayerEvaluationsAndNotes } from './PlayerEvaluationsAndNotes';

interface PlayerDetailPanelProps {
  player?: Player;
  teamStats: any[];
  disciplineSummary?: PlayerDisciplineSummary;
  onEdit: (p: Player) => void;
  onArchive: (id: string) => void;
  onRestore: (id: string) => void;
  onDelete: (id: string) => void;
  onQuickStatus: (id: string, status: 'available' | 'injured' | 'unavailable', isSuspended?: boolean) => void;
  onUpdateNotes: (id: string, notes: string) => void;
  onAddEvaluation: (id: string, rating: number, notes: string) => void;
  onUpdateDiscipline: (id: string, state: PlayerDisciplineState, isSuspended: boolean, reason?: string) => void;
  onMarkSuspensionServed: (id: string) => void;
}

export const PlayerDetailPanel: React.FC<PlayerDetailPanelProps> = ({
  player,
  teamStats,
  disciplineSummary,
  onEdit,
  onArchive,
  onRestore,
  onDelete,
  onQuickStatus,
  onUpdateNotes,
  onAddEvaluation,
  onUpdateDiscipline,
  onMarkSuspensionServed,
}) => {
  if (!player) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-8 text-center text-[13px] text-slate-500 shadow-xs">
        Selecciona un jugador de la lista para ver su expediente.
      </div>
    );
  }

  const s = (teamStats.find(st => String(st.playerId) === String(player.id)) || {}) as any;
  const matches = s.matches || 0;
  const starts = s.starts || 0;
  const callUps = s.callUps || 0;
  const mins = s.minutesPlayed || 0;
  const startRatio = callUps > 0 ? Math.round((starts / callUps) * 100) : 0;
  const avgMins = matches > 0 ? Math.round(mins / matches) : 0;
  const isGK = player.position === 'POR' || player.position === 'PT';

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-5 max-h-[calc(100vh-5rem)] overflow-y-auto custom-scrollbar shadow-xs">
      <div className="flex flex-col sm:flex-row items-start justify-between gap-4 pb-5 mb-5 border-b border-slate-200">
        <div className="flex gap-3.5 min-w-0">
          <div className="relative w-14 h-14 shrink-0">
            {player.photoUrl || player.avatar ? (
              <img src={player.photoUrl || player.avatar} alt={player.name} className="w-14 h-14 rounded-full object-cover border border-slate-300 bg-slate-100" />
            ) : (
              <div className="w-14 h-14 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center font-mono font-bold text-[22px] text-slate-900">
                {player.number}
              </div>
            )}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 mb-1 flex-wrap font-mono text-[11px] text-slate-500">
              <span className="font-bold text-slate-900">#{player.number}</span>
              <span>/</span>
              <span>{getPlayerLine(player) || 'Jugador'}</span>
              {player.originOrLicense && <span>· {player.originOrLicense}</span>}
            </div>
            <h2 className="text-[18px] font-bold text-slate-900 tracking-[-0.02em] mb-2 flex items-center gap-2 flex-wrap">
              <span>{player.name}</span>
              {player.isActive === false && (
                <span className="font-mono text-[10px] px-1.5 py-0.5 bg-rose-50 text-rose-700 border border-rose-200 rounded uppercase">Baja</span>
              )}
            </h2>
            <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
              {player.birthDate && <span className="px-2 py-0.5 bg-slate-100 border border-slate-200 rounded text-slate-700">{formatAge(player.birthDate)}</span>}
              {player.height && <span className="px-2 py-0.5 bg-slate-100 border border-slate-200 rounded text-slate-700">{player.height}</span>}
              {player.weight && <span className="px-2 py-0.5 bg-slate-100 border border-slate-200 rounded text-slate-700">{player.weight} kg</span>}
              <span className="px-2 py-0.5 bg-slate-100 border border-slate-200 rounded text-slate-700">{player.foot || 'Diestro'}</span>
            </div>

            <div className="flex items-center gap-1.5 mt-2.5 pt-2.5 border-t border-slate-100 flex-wrap">
              <span className="text-[10px] text-slate-500 uppercase font-semibold mr-0.5">Estado:</span>
              {([
                ['Disp.', isCallable(player), () => onQuickStatus(player.id, 'available', false), 'bg-emerald-50 text-emerald-700 border-emerald-300'],
                ['Lesión', player.status === 'injured', () => onQuickStatus(player.id, 'injured', false), 'bg-amber-50 text-amber-800 border-amber-300'],
                ['Sanción', Boolean(player.isSuspended), () => onQuickStatus(player.id, player.status, !player.isSuspended), 'bg-rose-50 text-rose-700 border-rose-300'],
                ['Ausente', player.status === 'unavailable', () => onQuickStatus(player.id, 'unavailable', false), 'bg-slate-200 text-slate-800 border-slate-300'],
              ] as const).map(([label, active, onClick, activeCls]) => (
                <button
                  key={label}
                  type="button"
                  onClick={onClick}
                  className={`h-6 px-2 rounded text-[10.5px] font-semibold cursor-pointer border ${
                    active ? activeCls : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex gap-1.5 shrink-0">
          <button type="button" onClick={() => onEdit(player)} className="p-2 rounded-md border border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50 cursor-pointer" title="Editar">
            <Edit2 className="w-3.5 h-3.5" />
          </button>
          <button type="button" onClick={() => (player.isActive !== false ? onArchive(player.id) : onRestore(player.id))} className="p-2 rounded-md border border-slate-200 bg-white text-slate-600 hover:text-amber-700 hover:bg-slate-50 cursor-pointer" title={player.isActive !== false ? 'Dar de baja' : 'Restaurar'}>
            <Archive className="w-3.5 h-3.5" />
          </button>
          <button type="button" onClick={() => onDelete(player.id)} className="p-2 rounded-md border border-slate-200 bg-white text-slate-600 hover:text-rose-600 hover:border-rose-200 cursor-pointer" title="Eliminar">
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {disciplineSummary && (
        <PlayerDisciplineCard player={player} summary={disciplineSummary} onUpdateDiscipline={onUpdateDiscipline} onMarkServed={onMarkSuspensionServed} />
      )}

      <h3 className="text-[11px] font-semibold uppercase tracking-[0.06em] text-slate-500 mb-2.5 flex items-center gap-1.5">
        <Activity className="w-3.5 h-3.5 text-[#059669]" /> Métricas de Temporada
      </h3>
      <div className="grid grid-cols-3 gap-2 mb-5">
        {[
          ['Ratio Titular', `${startRatio}% (${starts}/${callUps})`],
          ['Min / Partido', `${avgMins}'`],
          [isGK ? 'Porterías a Cero' : 'Impacto (G+A)', isGK ? `${s.cleanSheets || 0}` : `${(s.goals || 0) + (s.assists || 0)}`],
          ['Partidos', `${matches}`],
          ['Goles / Asist.', `${s.goals || 0} / ${s.assists || 0}`],
          ['Tarjetas (A/R)', `${s.yellows || 0} / ${s.reds || 0}`],
        ].map(([label, val]) => (
          <div key={label} className="bg-slate-50 border border-slate-200 rounded-md p-2.5">
            <span className="text-slate-500 text-[10px] uppercase font-medium block mb-0.5">{label}</span>
            <span className="font-mono tabular-nums text-[14px] font-bold text-slate-900">{val}</span>
          </div>
        ))}
      </div>

      <PlayerEvaluationsAndNotes
        playerId={player.id}
        initialNotes={player.notes || ''}
        evaluations={player.evaluations}
        onAddEvaluation={onAddEvaluation}
        onUpdateNotes={onUpdateNotes}
      />
    </div>
  );
};
