import React from 'react';
import { Goal, Handshake } from 'lucide-react';
import type { Player } from '../../../types';
import { getShortPlayerName } from '../domain/liveMatchUtils';

interface LiveMatchGoalAndOwnGoalModalsProps {
  onField: Player[];
  goalFlow: { step: 'scorer' | 'question' | 'assister'; scorerId?: string } | null;
  ownGoalModal: 'choose' | 'contra_player' | null;
  onCancel: () => void;
  onAssignScorer: (id: string) => void;
  onAssignAssister: (id: string) => void;
  onGoalQuestion: (hasAssist: boolean) => void;
  onOwnGoalFavor: () => void;
  onSelectOwnGoalContra: () => void;
  onOwnGoalContra: (playerId?: string) => void;
}

export const LiveMatchGoalAndOwnGoalModals: React.FC<LiveMatchGoalAndOwnGoalModalsProps> = ({
  onField, goalFlow, ownGoalModal, onCancel, onAssignScorer, onAssignAssister, onGoalQuestion,
  onOwnGoalFavor, onSelectOwnGoalContra, onOwnGoalContra,
}) => {
  return (
    <>
      {goalFlow && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex flex-col justify-end">
          <div className="max-h-[90vh] overflow-y-auto custom-scrollbar bg-white w-full max-w-2xl mx-auto border-t md:border border-slate-200 rounded-t-2xl p-6 shadow-xl">
            <div className="flex justify-between items-center mb-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Goal className="w-5 h-5 text-[#059669]" />
                  {goalFlow.step === 'scorer' && 'Paso 1: ¿Quién marcó el gol?'}
                  {goalFlow.step === 'question' && 'Paso 2: ¿Hubo asistencia?'}
                  {goalFlow.step === 'assister' && 'Paso 3: ¿Quién dio la asistencia?'}
                </h2>
                <p className="text-slate-600 text-xs mt-1">
                  {goalFlow.step === 'scorer' && 'Selecciona al goleador en el campo o marca Gol en Propia del Rival.'}
                  {goalFlow.step === 'question' && 'Indica si fue una jugada individual o hubo asistencia.'}
                  {goalFlow.step === 'assister' && 'Selecciona al asistente en el campo.'}
                </p>
              </div>
              <button type="button" onClick={onCancel} className="w-9 h-9 bg-slate-100 rounded-full flex items-center justify-center text-slate-500 hover:text-slate-900 cursor-pointer">✕</button>
            </div>

            <div className="max-h-[50vh] overflow-y-auto pb-4 custom-scrollbar pr-1 space-y-4">
              {goalFlow.step === 'scorer' && (
                <button type="button" onClick={onOwnGoalFavor} className="w-full py-3 px-4 rounded-xl bg-amber-50 border border-amber-300 hover:bg-amber-100 text-amber-900 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer">
                  Gol en Propia Puerta del Rival (+1 a nuestro favor sin asignar goleador)
                </button>
              )}

              {(goalFlow.step === 'scorer' || goalFlow.step === 'assister') && (
                <div className="grid grid-cols-4 sm:grid-cols-5 gap-2.5">
                  {onField.filter(p => (goalFlow.step === 'assister' ? p.id !== goalFlow.scorerId : true)).map(p => (
                    <button key={p.id} type="button" onClick={() => (goalFlow.step === 'scorer' ? onAssignScorer(p.id) : onAssignAssister(p.id))} className="flex flex-col items-center justify-center p-2.5 bg-slate-50 border border-slate-200 rounded-lg hover:border-[#059669] hover:bg-emerald-50 cursor-pointer">
                      <div className="w-10 h-10 rounded-full bg-white border border-slate-200 text-slate-900 flex items-center justify-center font-bold font-mono text-base mb-1.5">{p.number}</div>
                      <span className="text-xs font-bold text-slate-900 text-center line-clamp-1 w-full">{getShortPlayerName(p)}</span>
                    </button>
                  ))}
                </div>
              )}

              {goalFlow.step === 'question' && (
                <div className="grid grid-cols-2 gap-3">
                  <button type="button" onClick={() => onGoalQuestion(true)} className="flex flex-col items-center justify-center gap-2.5 py-6 bg-emerald-50 border border-emerald-200 rounded-xl hover:bg-emerald-100 cursor-pointer">
                    <Handshake className="w-7 h-7 text-[#059669]" />
                    <span className="font-bold text-slate-900 text-sm">Sí, hubo asistencia</span>
                  </button>
                  <button type="button" onClick={() => onGoalQuestion(false)} className="flex flex-col items-center justify-center gap-2.5 py-6 bg-slate-50 border border-slate-200 rounded-xl hover:bg-slate-100 cursor-pointer">
                    <Goal className="w-7 h-7 text-slate-700" />
                    <span className="font-bold text-slate-900 text-sm">No, jugada individual</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {ownGoalModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 mb-5">
              <div>
                <h3 className="text-base font-bold text-slate-900">Gol en Propia Puerta (P.P.)</h3>
                <p className="text-xs text-slate-600">{ownGoalModal === 'choose' ? '¿A favor de qué equipo sube el gol en propia?' : 'Selecciona qué jugador lo cometió (o déjalo genérico)'}</p>
              </div>
              <button type="button" onClick={onCancel} className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-500 hover:text-slate-900 cursor-pointer">✕</button>
            </div>

            {ownGoalModal === 'choose' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button type="button" onClick={onOwnGoalFavor} className="p-4 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 flex flex-col items-center text-center gap-1.5 cursor-pointer">
                  <div className="text-xs font-bold uppercase text-[#059669]">P.P. a Favor (+1)</div>
                  <div className="text-xs text-slate-700">Jugador rival marca en su portería</div>
                </button>
                <button type="button" onClick={onSelectOwnGoalContra} className="p-4 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 flex flex-col items-center text-center gap-1.5 cursor-pointer">
                  <div className="text-xs font-bold uppercase text-rose-700">P.P. en Contra (+1)</div>
                  <div className="text-xs text-slate-700">Jugador nuestro marca en nuestra portería</div>
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <button type="button" onClick={() => onOwnGoalContra(undefined)} className="w-full py-2.5 px-4 rounded-lg bg-amber-50 border border-amber-300 hover:bg-amber-100 text-amber-900 font-bold text-xs cursor-pointer">
                  Registrar genérico: &quot;Gol en Propia (P.P.)&quot; sin jugador
                </button>
                <div className="grid grid-cols-4 gap-2 max-h-56 overflow-y-auto custom-scrollbar">
                  {onField.map(p => (
                    <button key={p.id} type="button" onClick={() => onOwnGoalContra(p.id)} className="flex flex-col items-center justify-center p-2 bg-slate-50 border border-slate-200 rounded-md hover:border-rose-400 cursor-pointer">
                      <span className="text-sm font-bold text-slate-900 font-mono">{p.number}</span>
                      <span className="text-[10px] text-slate-600 truncate w-full text-center">{getShortPlayerName(p)}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};
