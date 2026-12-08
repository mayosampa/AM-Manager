import React, { useEffect, useState } from 'react';
import { Camera, ChevronDown, ChevronRight, Upload } from 'lucide-react';
import type { Player } from '../../../types';

interface PlayerOptionalFieldsSectionProps {
  isOpenResetKey: string;
  playerForm: Partial<Player>;
  onChangeForm: React.Dispatch<React.SetStateAction<Partial<Player>>>;
  onUploadPhoto: (file: File) => void;
}

export const PlayerOptionalFieldsSection: React.FC<PlayerOptionalFieldsSectionProps> = ({
  isOpenResetKey,
  playerForm,
  onChangeForm,
  onUploadPhoto,
}) => {
  const [showOptional, setShowOptional] = useState(false);

  useEffect(() => {
    setShowOptional(false);
  }, [isOpenResetKey]);

  return (
    <div className="border border-slate-200 rounded-lg overflow-hidden bg-slate-50">
      <button
        type="button"
        onClick={() => setShowOptional(prev => !prev)}
        className="w-full px-3 py-2 flex items-center justify-between text-[12px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
      >
        <span>Datos opcionales (foto, edad, físico)</span>
        {showOptional ? <ChevronDown className="w-4 h-4 text-slate-500" /> : <ChevronRight className="w-4 h-4 text-slate-500" />}
      </button>

      {showOptional && (
        <div className="p-3 border-t border-slate-200 bg-white space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full overflow-hidden bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0">
              {playerForm.photoUrl || playerForm.avatar ? (
                <img src={playerForm.photoUrl || playerForm.avatar} alt={playerForm.name || 'Jugador'} className="w-full h-full object-cover" />
              ) : (
                <Camera className="w-5 h-5 text-slate-400" />
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="h-7 px-2.5 bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 rounded-md text-[11px] font-semibold cursor-pointer flex items-center gap-1.5">
                <Upload className="w-3 h-3 text-slate-500" />
                <span>{playerForm.photoUrl || playerForm.avatar ? 'Cambiar Foto' : 'Subir Foto'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={e => {
                    const f = e.target.files?.[0];
                    if (f) onUploadPhoto(f);
                    e.target.value = '';
                  }}
                  className="hidden"
                />
              </label>
              {(playerForm.photoUrl || playerForm.avatar) && (
                <button
                  type="button"
                  onClick={() => onChangeForm(prev => ({ ...prev, photoUrl: undefined, avatar: undefined }))}
                  className="h-7 px-2 bg-rose-50 border border-rose-200 text-rose-700 rounded-md text-[11px] font-semibold cursor-pointer"
                >
                  Quitar
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-medium text-slate-600 block mb-1">Fecha Nacimiento</label>
              <input
                type="date"
                value={playerForm.birthDate || ''}
                onChange={e => onChangeForm(prev => ({ ...prev, birthDate: e.target.value }))}
                className="w-full h-8 bg-white border border-slate-300 rounded-md px-2 text-[12px] text-slate-900"
              />
            </div>
            <div>
              <label className="text-[11px] font-medium text-slate-600 block mb-1">Pierna Dominante</label>
              <select
                value={playerForm.foot || 'Diestro'}
                onChange={e => onChangeForm(prev => ({ ...prev, foot: e.target.value }))}
                className="w-full h-8 bg-white border border-slate-300 rounded-md px-2 text-[12px] text-slate-900"
              >
                <option value="Diestro">Diestro</option>
                <option value="Zurdo">Zurdo</option>
                <option value="Ambidiestro">Ambidiestro</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-medium text-slate-600 block mb-1">Altura (m)</label>
              <input
                type="text"
                value={playerForm.height || ''}
                onChange={e => onChangeForm(prev => ({ ...prev, height: e.target.value }))}
                placeholder="1.80m"
                className="w-full h-8 bg-white border border-slate-300 rounded-md px-2.5 text-[12px] font-mono text-slate-900"
              />
            </div>
            <div>
              <label className="text-[11px] font-medium text-slate-600 block mb-1">Peso (kg)</label>
              <input
                type="text"
                value={playerForm.weight || ''}
                onChange={e => onChangeForm(prev => ({ ...prev, weight: e.target.value }))}
                placeholder="74"
                className="w-full h-8 bg-white border border-slate-300 rounded-md px-2.5 text-[12px] font-mono text-slate-900"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
