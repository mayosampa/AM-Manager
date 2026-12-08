import React from 'react';
import { AlertTriangle, Lock, ShieldCheck } from 'lucide-react';
import type { Player } from '../../../types';
import type { PlayerDisciplineSummary } from '../domain/disciplineCalculator';

interface PreMatchDisciplineBannerProps {
  suspendedPlayers: Array<{ player: Player; summary: PlayerDisciplineSummary }>;
  warnedPlayers: Array<{ player: Player; summary: PlayerDisciplineSummary }>;
  selectedIds: Set<string>;
  onAttemptCallUpSuspended: (player: Player, summary: PlayerDisciplineSummary) => void;
}

export const PreMatchDisciplineBanner: React.FC<PreMatchDisciplineBannerProps> = ({
  suspendedPlayers,
  warnedPlayers,
  selectedIds,
  onAttemptCallUpSuspended,
}) => {
  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
      <div className="px-5 py-3.5 bg-emerald-50/70 border-b border-emerald-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-start sm:items-center gap-2.5">
          <ShieldCheck className="w-5 h-5 text-[#059669] shrink-0 mt-0.5 sm:mt-0" />
          <div>
            <h2 className="text-[13px] font-bold text-slate-900">
              Control Disciplinario Interno de Convocatoria
            </h2>
            <p className="text-[11.5px] text-slate-600 mt-0.5">
              Cálculo privado a partir de las actas registradas en tu equipo. Recuerda confirmar siempre con el acta arbitral y comité oficial.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {warnedPlayers.length > 0 && (
            <span className="font-mono text-[11px] px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 font-semibold">
              {warnedPlayers.length} apercibido(s)
            </span>
          )}
          <span className="font-mono text-[11px] px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-200 font-semibold">
            {suspendedPlayers.length} sancionado(s)
          </span>
        </div>
      </div>

      <div className="p-4 space-y-3">
        {warnedPlayers.length > 0 && (
          <div className="p-3 rounded-lg bg-amber-50 border border-amber-200">
            <div className="text-[11.5px] font-bold text-amber-900 flex items-center gap-1.5 mb-2">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <span>Apercibidos (a 1 amarilla de sanción por ciclo):</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {warnedPlayers.map(({ player, summary }) => (
                <span
                  key={player.id}
                  className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-white border border-amber-300 text-[11px] font-medium text-amber-950"
                >
                  <span className="font-mono font-bold text-amber-700">#{player.number}</span>
                  <span>{player.name}</span>
                  <span className="font-mono text-[10px] text-amber-700 font-bold">
                    ({summary.cycleYellows}/{summary.cycleLimit} 🟨)
                  </span>
                </span>
              ))}
            </div>
          </div>
        )}

        <div>
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-[12px] font-bold text-rose-700 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 shrink-0" />
              <span>Sancionados (No convocables por defecto)</span>
            </h3>
          </div>

          {suspendedPlayers.length === 0 ? (
            <p className="text-[12px] text-slate-500">
              Ningún jugador de la plantilla activa figura como sancionado según las actas internas.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {suspendedPlayers.map(({ player, summary }) => {
                const isCalledAnyway = selectedIds.has(player.id);
                return (
                  <div
                    key={player.id}
                    className={`flex items-start justify-between gap-3 p-3 rounded-lg border ${
                      isCalledAnyway ? 'bg-rose-100/80 border-rose-400' : 'bg-rose-50/70 border-rose-200'
                    }`}
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <div className="w-7 h-7 rounded-md bg-rose-100 border border-rose-300 text-rose-700 flex items-center justify-center shrink-0">
                        <Lock className="w-3.5 h-3.5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono text-[11px] font-bold text-rose-700">#{player.number}</span>
                          <span className="text-[13px] font-bold text-slate-900 truncate">{player.name}</span>
                          <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-rose-200/70 text-rose-900 font-semibold">
                            {summary.pendingSuspensionMatches} p. pend.
                          </span>
                        </div>
                        <p className="text-[11px] text-rose-800 mt-0.5 leading-snug">
                          {summary.reasonLabel}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onAttemptCallUpSuspended(player, summary)}
                      className={`h-7 px-2.5 rounded text-[10.5px] font-semibold shrink-0 cursor-pointer border transition-colors ${
                        isCalledAnyway
                          ? 'bg-rose-700 text-white border-rose-700'
                          : 'bg-white text-rose-700 border-rose-300 hover:bg-rose-100'
                      }`}
                    >
                      {isCalledAnyway ? 'Quitar aviso' : 'Convocar igual'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
