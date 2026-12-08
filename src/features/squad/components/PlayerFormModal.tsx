import React from 'react';
import { Loader2, X } from 'lucide-react';
import type { Player } from '../../../types';
import { LINE_GROUPS, POSITION_CATALOG, getGroupForPosition, getPlayerLine, isCatalogPosition } from '../domain/positions';
import { PlayerOptionalFieldsSection } from './PlayerOptionalFieldsSection';

interface PlayerFormModalProps {
  isOpen: boolean;
  isEditing: boolean;
  playerForm: Partial<Player>;
  formError: string;
  isSaving: boolean;
  onChangeForm: React.Dispatch<React.SetStateAction<Partial<Player>>>;
  onUploadPhoto: (file: File) => void;
  onSave: () => void;
  onClose: () => void;
}

const ORIGIN_OPTIONS = ['Primer Equipo', 'Filial / Cantera', 'Juvenil', 'Cedido', 'A Prueba'];

export const PlayerFormModal: React.FC<PlayerFormModalProps> = ({
  isOpen,
  isEditing,
  playerForm,
  formError,
  isSaving,
  onChangeForm,
  onUploadPhoto,
  onSave,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] bg-slate-900/50 backdrop-blur-xs flex justify-center items-center p-4">
      <div className="max-h-[90vh] overflow-y-auto custom-scrollbar bg-white border border-slate-200 p-6 rounded-xl max-w-md w-full relative shadow-xl text-slate-900">
        <button type="button" onClick={onClose} className="absolute top-4 right-4 text-slate-400 hover:text-slate-900 cursor-pointer">
          <X className="w-4 h-4" />
        </button>

        <h2 className="text-[16px] font-bold text-slate-900 mb-4">
          {isEditing ? 'Editar Ficha de Jugador' : 'Nuevo Jugador'}
        </h2>

        <div className="space-y-3.5">
          <div>
            <label className="text-[11px] font-semibold text-slate-600 block mb-1">Nombre o Apodo (ej. Dani, J. Pérez)</label>
            <input
              type="text"
              value={playerForm.name || ''}
              onChange={e => onChangeForm(prev => ({ ...prev, name: e.target.value }))}
              placeholder="Ej. Dani o J. Pérez"
              className="w-full h-9 bg-white border border-slate-300 rounded-md px-3 text-[13px] text-slate-900 focus:border-[#059669] focus:outline-none"
            />
            <p className="text-[10.5px] text-slate-500 mt-1">
              En fútbol base se recomienda usar solo nombre de pila, apodo o inicial.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-semibold text-slate-600 block mb-1">Dorsal</label>
              <input
                type="number"
                min={0}
                max={99}
                value={playerForm.number ?? ''}
                onChange={e => {
                  const parsed = parseInt(e.target.value, 10);
                  onChangeForm(prev => ({ ...prev, number: Number.isNaN(parsed) ? undefined : parsed }));
                }}
                className="w-full h-9 bg-white border border-slate-300 rounded-md px-3 text-[13px] font-mono text-slate-900 focus:border-[#059669] focus:outline-none"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-600 block mb-1">Origen / Ficha</label>
              <select
                value={playerForm.originOrLicense || 'Primer Equipo'}
                onChange={e => onChangeForm(prev => ({ ...prev, originOrLicense: e.target.value }))}
                className="w-full h-9 bg-white border border-slate-300 rounded-md px-2.5 text-[12px] text-slate-900 focus:border-[#059669] focus:outline-none"
              >
                {ORIGIN_OPTIONS.map(opt => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                Pos. Principal ({getPlayerLine(playerForm) || 'Auto'})
              </label>
              <select
                value={playerForm.position || ''}
                onChange={e => {
                  const position = e.target.value;
                  const line = getGroupForPosition(position);
                  onChangeForm(prev => ({ ...prev, position, ...(line ? { positionGroup: line } : {}) }));
                }}
                className="w-full h-9 bg-white border border-slate-300 rounded-md px-2.5 text-[12px] text-slate-900 focus:border-[#059669] focus:outline-none"
              >
                <option value="" disabled>Selecciona posición</option>
                {LINE_GROUPS.map(line => (
                  <optgroup key={line} label={line}>
                    {POSITION_CATALOG[line].map(opt => (
                      <option key={opt.code} value={opt.code}>{opt.code} · {opt.label}</option>
                    ))}
                  </optgroup>
                ))}
                {playerForm.position && !isCatalogPosition(playerForm.position) && (
                  <option value={playerForm.position}>{playerForm.position} (heredada)</option>
                )}
              </select>
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-600 block mb-1">Pos. Secundaria</label>
              <select
                value={playerForm.secondaryPosition || ''}
                onChange={e => onChangeForm(prev => ({ ...prev, secondaryPosition: e.target.value }))}
                className="w-full h-9 bg-white border border-slate-300 rounded-md px-2.5 text-[12px] text-slate-900 focus:border-[#059669] focus:outline-none"
              >
                <option value="">Sin especificar</option>
                {LINE_GROUPS.map(line => (
                  <optgroup key={line} label={line}>
                    {POSITION_CATALOG[line].map(opt => (
                      <option key={opt.code} value={opt.code}>{opt.code} · {opt.label}</option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 items-end">
            <div>
              <label className="text-[11px] font-semibold text-slate-600 block mb-1">Estado</label>
              <select
                value={playerForm.status || 'available'}
                onChange={e =>
                  onChangeForm(prev => ({ ...prev, status: e.target.value as 'available' | 'injured' | 'unavailable' }))
                }
                className="w-full h-9 bg-white border border-slate-300 rounded-md px-2.5 text-[12px] text-slate-900 focus:border-[#059669] focus:outline-none"
              >
                <option value="available">Disponible</option>
                <option value="injured">Lesionado</option>
                <option value="unavailable">No disponible</option>
              </select>
            </div>
            <label className="h-9 flex items-center gap-2 cursor-pointer bg-slate-50 border border-slate-200 px-3 rounded-md">
              <input
                type="checkbox"
                checked={playerForm.isSuspended || false}
                onChange={e => onChangeForm(prev => ({ ...prev, isSuspended: e.target.checked }))}
                className="w-4 h-4 accent-rose-600 rounded"
              />
              <span className="text-[12px] font-semibold text-slate-800">Sancionado</span>
            </label>
          </div>

          <PlayerOptionalFieldsSection
            isOpenResetKey={`${isOpen}-${playerForm.id || 'new'}`}
            playerForm={playerForm}
            onChangeForm={onChangeForm}
            onUploadPhoto={onUploadPhoto}
          />

          <div>
            <label className="text-[11px] font-semibold text-slate-600 block mb-1">Observaciones Tácticas y Deportivas</label>
            <textarea
              value={playerForm.notes || ''}
              onChange={e => onChangeForm(prev => ({ ...prev, notes: e.target.value }))}
              rows={2}
              className="w-full bg-white border border-slate-300 rounded-md p-2.5 text-[12px] text-slate-900 focus:border-[#059669] focus:outline-none resize-none"
              placeholder="Anota perfil táctico o consignas deportivas. No introduzcas diagnósticos médicos, alergias ni datos clínicos; usa solo el estado de disponibilidad."
            />
          </div>

          {formError && (
            <p role="alert" className="text-[12px] font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-3 py-2">
              {formError}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
            <button type="button" onClick={onClose} className="h-9 px-4 rounded-md border border-slate-200 bg-white text-slate-700 text-[12px] font-medium hover:bg-slate-50 cursor-pointer">Cancelar</button>
            <button type="button" onClick={onSave} disabled={isSaving} className="h-9 px-4 rounded-md bg-[#059669] hover:bg-[#047857] text-white text-[12px] font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50">
              {isSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{isEditing ? 'Guardar Cambios' : 'Crear Jugador'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
