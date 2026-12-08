import React, { useState, useEffect } from 'react';
import { AlertTriangle, CheckCircle2, Edit3, Lock, ShieldCheck } from 'lucide-react';
import type { Player, PlayerDisciplineState } from '../../../types';
import type { PlayerDisciplineSummary } from '../domain/disciplineCalculator';

interface PlayerDisciplineCardProps {
  player: Player;
  summary: PlayerDisciplineSummary;
  onUpdateDiscipline: (playerId: string, state: PlayerDisciplineState, isSuspended: boolean, reason?: string) => void;
  onMarkServed: (playerId: string) => void;
}

export const PlayerDisciplineCard: React.FC<PlayerDisciplineCardProps> = ({
  player,
  summary,
  onUpdateDiscipline,
  onMarkServed,
}) => {
  const [editing, setEditing] = useState(false);
  const [initialYellows, setInitialYellows] = useState(0);
  const [manualPending, setManualPending] = useState(0);
  const [note, setNote] = useState('');

  useEffect(() => {
    setInitialYellows(Number(player.disciplineState?.initialCycleYellows || 0));
    setManualPending(
      player.disciplineState?.pendingSuspensionMatches !== undefined
        ? Number(player.disciplineState.pendingSuspensionMatches || 0)
        : player.isSuspended
        ? 1
        : 0
    );
    setNote(player.disciplineState?.suspensionNote || player.suspensionReason || '');
    setEditing(false);
  }, [player.id, player.disciplineState, player.isSuspended, player.suspensionReason]);

  const saveEdit = () => {
    const cleanYellows = Math.max(0, Math.floor(initialYellows || 0));
    const cleanPending = Math.max(0, Math.floor(manualPending || 0));
    const cleanNote = note.trim() || undefined;
    onUpdateDiscipline(
      player.id,
      {
        ...(player.disciplineState || {}),
        initialCycleYellows: cleanYellows,
        pendingSuspensionMatches: cleanPending,
        suspensionNote: cleanNote,
      },
      cleanPending > 0,
      cleanNote
    );
    setEditing(false);
  };

  return (
    <div className="mb-5 p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {summary.status === 'sancionado' ? (
            <Lock className="w-4 h-4 text-rose-600 shrink-0" />
          ) : summary.status === 'apercibido' ? (
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
          ) : (
            <ShieldCheck className="w-4 h-4 text-[#059669] shrink-0" />
          )}
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-700">
            Ciclo Disciplinario Interno
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="font-mono tabular-nums text-[12px] font-bold px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-900">
            {summary.cycleYellows}/{summary.cycleLimit} 🟨
          </span>
          {summary.status === 'apercibido' && (
            <span className="px-2 py-0.5 rounded bg-amber-100 border border-amber-300 text-amber-900 text-[10.5px] font-bold">
              Apercibido
            </span>
          )}
          {summary.status === 'sancionado' && (
            <span className="px-2 py-0.5 rounded bg-rose-100 border border-rose-300 text-rose-800 text-[10.5px] font-bold">
              Sancionado ({summary.pendingSuspensionMatches} p.)
            </span>
          )}
          <button
            type="button"
            onClick={() => setEditing(prev => !prev)}
            className="h-6 px-2 rounded bg-white border border-slate-200 text-slate-600 hover:text-slate-900 text-[11px] font-medium flex items-center gap-1 cursor-pointer"
            title="Ajustar amarillas previas o sanción manual"
          >
            <Edit3 className="w-3 h-3" />
            <span>{editing ? 'Cerrar' : 'Ajustar'}</span>
          </button>
        </div>
      </div>

      {/* Barra visual de puntos del ciclo */}
      <div className="flex items-center gap-1.5">
        {Array.from({ length: summary.cycleLimit }).map((_, idx) => {
          const filled = idx < summary.cycleYellows;
          return (
            <span
              key={idx}
              className={`h-2 flex-1 rounded-full ${
                filled
                  ? summary.status === 'apercibido'
                    ? 'bg-amber-500'
                    : 'bg-amber-400'
                  : 'bg-slate-200'
              }`}
            />
          );
        })}
      </div>

      {summary.reasonLabel && (
        <p className={`text-[11.5px] font-medium ${summary.status === 'sancionado' ? 'text-rose-700' : 'text-amber-800'}`}>
          {summary.reasonLabel}
        </p>
      )}

      {summary.status === 'sancionado' && (
        <button
          type="button"
          onClick={() => onMarkServed(player.id)}
          className="w-full h-8 px-3 rounded-md bg-rose-600 hover:bg-rose-700 text-white text-[11.5px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>Marcar partido de sanción cumplido</span>
        </button>
      )}

      {editing && (
        <div className="pt-2.5 border-t border-slate-200 space-y-2.5">
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-[10.5px] font-medium text-slate-600 block mb-1">
                Amarillas previas al alta
              </label>
              <input
                type="number"
                min={0}
                max={20}
                value={initialYellows}
                onChange={e => setInitialYellows(Number(e.target.value) || 0)}
                className="w-full h-8 bg-white border border-slate-300 rounded px-2.5 font-mono text-[12px] text-slate-900 focus:border-[#059669] focus:outline-none"
              />
            </div>
            <div>
              <label className="text-[10.5px] font-medium text-slate-600 block mb-1">
                Partidos sanción manual
              </label>
              <input
                type="number"
                min={0}
                max={30}
                value={manualPending}
                onChange={e => setManualPending(Number(e.target.value) || 0)}
                className="w-full h-8 bg-white border border-slate-300 rounded px-2.5 font-mono text-[12px] text-slate-900 focus:border-[#059669] focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label className="text-[10.5px] font-medium text-slate-600 block mb-1">
              Nota interna de sanción (opcional)
            </label>
            <input
              type="text"
              value={note}
              onChange={e => setNote(e.target.value)}
              placeholder="Ej. 5ª amarilla acumulada J12"
              className="w-full h-8 bg-white border border-slate-300 rounded px-2.5 text-[12px] text-slate-900 focus:border-[#059669] focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="h-7 px-2.5 rounded border border-slate-200 bg-white text-slate-600 text-[11px] font-medium cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={saveEdit}
              className="h-7 px-3 rounded bg-[#059669] hover:bg-[#047857] text-white text-[11px] font-semibold cursor-pointer"
            >
              Guardar ajuste
            </button>
          </div>
        </div>
      )}

      <p className="text-[10px] text-slate-400 leading-tight">
        Cálculo interno orientativo sobre tus actas guardadas. Verifica siempre el comité oficial antes del partido.
      </p>
    </div>
  );
};
