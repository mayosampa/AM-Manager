import React from 'react';
import { ChevronLeft, X } from 'lucide-react';
import type { Player } from '../../../types';
import { RivalSelector } from '../../rivals/components/RivalSelector';
import type { LiveSetupFormState } from '../hooks/useLiveMatchController';
import { getShortPlayerName } from '../domain/liveMatchUtils';

interface LiveMatchSetupCardProps {
  teamId?: string;
  modality?: 'F7' | 'F11';
  scheduledMatch?: any;
  setupForm: LiveSetupFormState;
  allAvailable: Player[];
  selectedStartersIds: string[];
  captainId: string | null;
  onChangeForm: (next: LiveSetupFormState) => void;
  onToggleStarter: (playerId: string) => void;
  onToggleCaptain: (playerId: string) => void;
  onStart: () => void;
  onExit: () => void;
}

export const LiveMatchSetupCard: React.FC<LiveMatchSetupCardProps> = ({
  teamId, modality, scheduledMatch, setupForm, allAvailable, selectedStartersIds, captainId,
  onChangeForm, onToggleStarter, onToggleCaptain, onStart, onExit,
}) => {
  const starterTarget = modality === 'F7' ? 7 : 11;

  return (
    <div className="flex flex-col h-full bg-[#F8FAFC] w-full items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-xl p-6 md:p-8 max-w-md w-full relative shadow-sm animate-in fade-in zoom-in-95">
        <button type="button" onClick={onExit} className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 border border-slate-200 text-slate-500 hover:text-slate-900 flex items-center justify-center transition-colors cursor-pointer" title="Cerrar y volver a Día de Partido (Esc)">
          <X className="w-4 h-4" />
        </button>

        <button type="button" onClick={onExit} className="mb-2 text-[12px] font-semibold text-slate-500 hover:text-slate-900 flex items-center gap-1 transition-colors cursor-pointer">
          <ChevronLeft className="w-4 h-4" />
          <span>Volver</span>
        </button>

        <h2 className="text-2xl font-bold text-slate-900 mb-6 text-center">Configurar Partido</h2>

        <div className="space-y-4 mb-6">
          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-slate-700 text-xs font-semibold mb-1">Mi Equipo</label>
              <input type="text" value={setupForm.myTeamName} readOnly disabled className="w-full h-10 bg-slate-100 border border-slate-200 rounded-md px-3 text-sm text-slate-600 cursor-not-allowed" />
            </div>
            <div>
              <label className="block text-slate-700 text-xs font-semibold mb-1">Condición</label>
              <div className="flex bg-slate-100 border border-slate-200 rounded-md p-1 h-10">
                {(['Local', 'Visitante'] as const).map(cond => (
                  <button
                    key={cond}
                    type="button"
                    onClick={() => !scheduledMatch && onChangeForm({ ...setupForm, condition: cond })}
                    className={`flex-1 text-xs rounded font-semibold transition-colors ${setupForm.condition === cond ? 'bg-white text-[#059669] shadow-xs border border-emerald-200' : 'text-slate-600 hover:text-slate-900'} ${scheduledMatch ? 'cursor-not-allowed opacity-75' : 'cursor-pointer'}`}
                  >
                    {cond}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-slate-700 text-xs font-semibold mb-1 flex items-center gap-1.5">
                <span>Nombre del Rival</span>
                {scheduledMatch && <span className="text-[10px] font-bold bg-emerald-50 text-[#059669] px-1.5 py-0.5 rounded-full border border-emerald-200">Calendario</span>}
              </label>
              {scheduledMatch ? (
                <input type="text" value={setupForm.opponent} disabled readOnly className="w-full h-10 bg-slate-100 border border-slate-200 text-slate-700 cursor-not-allowed rounded-md px-3 text-sm" />
              ) : (
                <RivalSelector teamId={teamId} value={setupForm.opponent} isAway={setupForm.condition === 'Visitante'} onChange={name => onChangeForm({ ...setupForm, opponent: name })} />
              )}
            </div>
            <div>
              <label className="block text-slate-700 text-xs font-semibold mb-1">Tipo de Partido</label>
              <select value={setupForm.type} onChange={e => onChangeForm({ ...setupForm, type: e.target.value as any })} className="w-full h-10 bg-white border border-slate-300 rounded-md px-3 text-sm text-slate-900 focus:outline-none focus:border-[#059669]">
                <option value="Liga">Liga</option>
                <option value="Amistoso">Amistoso</option>
                <option value="Copa">Copa</option>
                <option value="Torneo">Torneo</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-slate-700 text-xs font-semibold mb-1">Duración por Parte (min)</label>
            <input type="number" value={setupForm.halfDuration} onChange={e => onChangeForm({ ...setupForm, halfDuration: parseInt(e.target.value, 10) || 45 })} className="w-40 h-10 bg-white border border-slate-300 rounded-md px-3 text-sm text-slate-900 focus:outline-none focus:border-[#059669] font-mono tabular-nums" min={1} max={60} />
          </div>

          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="block text-slate-700 text-xs font-semibold">Titulares</label>
              <span className={`text-xs font-bold font-mono tabular-nums px-2 py-0.5 rounded-md border ${selectedStartersIds.length === starterTarget ? 'bg-emerald-50 text-[#059669] border-emerald-200' : 'bg-slate-100 text-slate-800 border-slate-200'}`}>
                {selectedStartersIds.length} / {starterTarget} Seleccionados
              </span>
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-5 gap-2 max-h-[200px] overflow-y-auto custom-scrollbar p-2.5 bg-slate-50 border border-slate-200 rounded-lg">
              {allAvailable.map(p => {
                const isSelected = selectedStartersIds.includes(p.id);
                return (
                  <div key={p.id} className="relative">
                    <button
                      type="button"
                      onClick={() => onToggleStarter(p.id)}
                      className={`w-full flex flex-col items-center justify-center p-2 rounded-lg border transition-all cursor-pointer ${isSelected ? 'bg-emerald-50 border-[#059669] text-[#059669]' : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'}`}
                    >
                      <div className="text-sm font-bold font-mono mb-0.5">{p.number}</div>
                      <div className="text-[10px] truncate w-full text-center font-medium">{getShortPlayerName(p)}</div>
                    </button>
                    {isSelected && (
                      <button
                        type="button"
                        onClick={e => { e.stopPropagation(); onToggleCaptain(p.id); }}
                        className={`absolute -top-1.5 -right-1.5 w-5 h-5 flex items-center justify-center rounded-full text-[10px] font-bold border transition-colors cursor-pointer ${captainId === p.id ? 'bg-amber-400 text-slate-900 border-amber-500' : 'bg-white text-slate-500 border-slate-300 hover:border-amber-400'}`}
                        title="Asignar Capitán"
                      >
                        C
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 mt-4">
          <button type="button" onClick={onExit} className="h-10 px-4 bg-white text-slate-700 border border-slate-200 font-semibold rounded-lg hover:bg-slate-50 transition-colors text-sm cursor-pointer">
            Cancelar
          </button>
          <button type="button" onClick={onStart} className="flex-1 h-10 bg-[#059669] hover:bg-[#047857] text-white font-bold rounded-lg transition-colors text-sm cursor-pointer shadow-xs">
            Iniciar Partido
          </button>
        </div>
      </div>
    </div>
  );
};
