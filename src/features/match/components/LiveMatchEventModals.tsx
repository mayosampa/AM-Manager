import React from 'react';
import { CheckCircle2, Loader2, Shield, Swords } from 'lucide-react';
import type { EventType, Player } from '../../../types';
import { getEventActionTitle, getShortPlayerName } from '../domain/liveMatchUtils';
import type { LiveMatchConfig } from '../hooks/useLiveMatchController';

interface LiveMatchEventModalsProps {
  onField: Player[];
  availableBench: Player[];
  matchConfig: LiveMatchConfig;
  score: { home: number; away: number };
  pendingEvent: EventType | null;
  teamSelectEvent: EventType | null;
  subStep: 'out' | 'in';
  isEndMatchModalOpen: boolean;
  isSaving: boolean;
  saveToast: boolean;
  onCancel: () => void;
  onAssignPlayer: (playerId: string) => void;
  onSelectTeam: (team: 'myTeam' | 'rival') => void;
  onCloseEndModal: () => void;
  onConfirmEndMatch: () => void;
}

export const LiveMatchEventModals: React.FC<LiveMatchEventModalsProps> = ({
  onField, availableBench, matchConfig, score, pendingEvent, teamSelectEvent, subStep,
  isEndMatchModalOpen, isSaving, saveToast, onCancel, onAssignPlayer, onSelectTeam, onCloseEndModal, onConfirmEndMatch,
}) => {
  return (
    <>
      {pendingEvent && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex flex-col justify-end">
          <div className="max-h-[90vh] overflow-y-auto custom-scrollbar bg-white w-full max-w-2xl mx-auto border-t md:border border-slate-200 rounded-t-2xl p-6 shadow-xl">
            <div className="flex justify-between items-center mb-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {pendingEvent === 'sub' ? (subStep === 'out' ? 'Paso 1: Jugador que SALE' : 'Paso 2: Jugador que ENTRA') : getEventActionTitle(pendingEvent)}
                </h2>
                <p className="text-slate-600 text-xs mt-1">
                  {pendingEvent === 'sub' ? (subStep === 'out' ? 'Mostrando jugadores en el campo.' : 'Mostrando jugadores en el banquillo.') : 'Toca a un jugador para registrar la acción.'}
                </p>
              </div>
              <button type="button" onClick={onCancel} className="w-9 h-9 bg-slate-100 rounded-full flex items-center justify-center text-slate-500 hover:text-slate-900 cursor-pointer">✕</button>
            </div>

            <div className="max-h-[50vh] overflow-y-auto pb-4 custom-scrollbar pr-1 space-y-5">
              {pendingEvent !== 'sub' ? (
                <>
                  <div>
                    <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2.5">En el campo</h3>
                    <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
                      {onField.map(p => (
                        <button key={p.id} type="button" onClick={() => onAssignPlayer(p.id)} className="flex flex-col items-center justify-center p-2 bg-slate-50 border border-slate-200 rounded-lg hover:border-[#059669] hover:bg-emerald-50 cursor-pointer">
                          <div className="w-9 h-9 rounded-full bg-white border border-slate-200 text-slate-900 flex items-center justify-center font-bold font-mono text-sm mb-1">{p.number}</div>
                          <span className="text-[10.5px] font-bold text-slate-900 text-center line-clamp-1 w-full">{getShortPlayerName(p)}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2.5">Banquillo</h3>
                    <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
                      {availableBench.map(p => (
                        <button key={p.id} type="button" onClick={() => onAssignPlayer(p.id)} className="flex flex-col items-center justify-center p-2 bg-slate-50 border border-slate-200 rounded-lg hover:border-slate-400 cursor-pointer opacity-80 hover:opacity-100">
                          <div className="w-9 h-9 rounded-full bg-white border border-slate-200 text-slate-700 flex items-center justify-center font-bold font-mono text-sm mb-1">{p.number}</div>
                          <span className="text-[10.5px] font-medium text-slate-700 text-center line-clamp-1 w-full">{getShortPlayerName(p)}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <div className="grid grid-cols-4 sm:grid-cols-5 gap-2.5">
                  {(subStep === 'in' ? availableBench : onField).map(p => (
                    <button key={p.id} type="button" onClick={() => onAssignPlayer(p.id)} className="flex flex-col items-center justify-center p-2.5 bg-slate-50 border border-slate-200 rounded-lg hover:border-[#059669] hover:bg-emerald-50 cursor-pointer">
                      <div className="w-10 h-10 rounded-full bg-white border border-slate-200 text-slate-900 flex items-center justify-center font-bold font-mono text-base mb-1.5">{p.number}</div>
                      <span className="text-xs font-bold text-slate-900 text-center line-clamp-1 w-full">{getShortPlayerName(p)}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {teamSelectEvent && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 mb-5">
              <div>
                <h3 className="text-base font-bold text-slate-900">{getEventActionTitle(teamSelectEvent)}</h3>
                <p className="text-xs text-slate-600">¿De qué equipo ha sido la acción?</p>
              </div>
              <button type="button" onClick={onCancel} className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-500 hover:text-slate-900 cursor-pointer">✕</button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button type="button" onClick={() => onSelectTeam('myTeam')} className="p-4 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 flex flex-col items-center text-center gap-2 cursor-pointer">
                <Shield className="w-7 h-7 text-[#059669]" />
                <div className="font-bold text-slate-900 text-sm line-clamp-1">{matchConfig.myTeamName}</div>
                <span className="text-[11px] text-slate-600">{teamSelectEvent === 'corner' ? 'Sumar (+1)' : 'Seleccionar jugador (+1)'}</span>
              </button>
              <button type="button" onClick={() => onSelectTeam('rival')} className="p-4 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 flex flex-col items-center text-center gap-2 cursor-pointer">
                <Swords className="w-7 h-7 text-rose-600" />
                <div className="font-bold text-slate-900 text-sm line-clamp-1">{matchConfig.opponent}</div>
                <span className="text-[11px] text-slate-600">Sumar a estadística global (+1)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {isEndMatchModalOpen && (
        <div className="fixed inset-0 z-[100] bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="max-h-[90vh] overflow-y-auto custom-scrollbar bg-white border border-slate-200 rounded-xl p-6 max-w-md w-full shadow-xl">
            <h2 className="text-xl font-bold text-slate-900 mb-4 text-center">Fin del Partido</h2>
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-5 mb-5 text-center">
              <div className="text-slate-500 text-xs font-bold uppercase tracking-wider mb-2">Resultado final</div>
              <div className="flex justify-between items-center w-full">
                <div className="flex flex-col items-center flex-1">
                  <span className="text-xs font-bold text-slate-600 uppercase mb-1 truncate max-w-[100px]">{matchConfig.condition === 'Local' ? matchConfig.myTeamName : matchConfig.opponent}</span>
                  <span className="text-4xl font-bold font-mono tabular-nums text-slate-900">{score.home}</span>
                </div>
                <div className="text-slate-300 text-2xl font-bold px-2">-</div>
                <div className="flex flex-col items-center flex-1">
                  <span className="text-xs font-bold text-slate-600 uppercase mb-1 truncate max-w-[100px]">{matchConfig.condition === 'Local' ? matchConfig.opponent : matchConfig.myTeamName}</span>
                  <span className="text-4xl font-bold font-mono tabular-nums text-slate-900">{score.away}</span>
                </div>
              </div>
            </div>
            {saveToast && (
              <div className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center justify-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#059669]" /> <span>Partido guardado correctamente</span>
              </div>
            )}
            <p className="text-slate-600 text-sm text-center mb-6">¿Guardar en el Historial? El resultado se sincronizará automáticamente con el planificador.</p>
            <div className="flex gap-3">
              <button type="button" onClick={() => !isSaving && onCloseEndModal()} disabled={isSaving} className="flex-1 h-10 bg-white text-slate-700 font-semibold rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-50 cursor-pointer">Cancelar</button>
              <button type="button" onClick={onConfirmEndMatch} disabled={isSaving} className="flex-1 h-10 bg-[#059669] hover:bg-[#047857] text-white font-bold rounded-lg disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer">
                {isSaving ? <><Loader2 className="w-4 h-4 animate-spin" /> <span>Guardando...</span></> : 'Guardar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
