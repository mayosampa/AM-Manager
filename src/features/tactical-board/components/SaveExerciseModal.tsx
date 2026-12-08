import React from 'react';
import { Loader2, Lock, Shield, X } from 'lucide-react';
import type { ExerciseVisibility } from '../../../infrastructure/database/db';

interface ExerciseMetaDraft {
  id?: string;
  createdAt?: number;
  title: string;
  category: string;
  duration: number;
  modality: 'F7' | 'F11' | 'Universal';
  notes: string;
  visibility?: ExerciseVisibility;
}

interface SaveExerciseModalProps {
  isOpen: boolean;
  meta: ExerciseMetaDraft;
  categories: string[];
  hasClub: boolean;
  clubName?: string;
  isSaving: boolean;
  onChangeMeta: React.Dispatch<React.SetStateAction<ExerciseMetaDraft>>;
  onConfirm: (mode: 'overwrite' | 'copy') => void;
  onClose: () => void;
}

export const SaveExerciseModal: React.FC<SaveExerciseModalProps> = ({
  isOpen,
  meta,
  categories,
  hasClub,
  clubName,
  isSaving,
  onChangeMeta,
  onConfirm,
  onClose,
}) => {
  if (!isOpen) return null;
  const visibility: ExerciseVisibility = meta.visibility === 'club' && hasClub ? 'club' : 'private';

  return (
    <div className="fixed inset-0 z-[80] bg-slate-900/45 backdrop-blur-xs flex justify-center items-center p-4 animate-in fade-in">
      <div className="max-h-[90vh] overflow-y-auto custom-scrollbar bg-white border border-slate-200 rounded-lg p-6 w-full max-w-md shadow-lg relative text-slate-900">
        <button type="button" onClick={onClose} className="absolute top-4 right-4 text-slate-400 hover:text-slate-900 cursor-pointer">
          <X className="w-5 h-5" />
        </button>
        <h3 className="text-xl font-bold text-slate-900 mb-5">Guardar en la Biblioteca</h3>
        <div className="space-y-4 mb-6">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-600 text-sm font-medium mb-1">Título</label>
              <input
                type="text"
                value={meta.title}
                onChange={e => onChangeMeta(prev => ({ ...prev, title: e.target.value }))}
                className="w-full bg-white border border-slate-300 rounded-md px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#059669]"
                autoFocus
              />
            </div>
            <div>
              <label className="block text-slate-600 text-sm font-medium mb-1">Categoría</label>
              <select
                value={meta.category}
                onChange={e => onChangeMeta(prev => ({ ...prev, category: e.target.value }))}
                className="w-full bg-white border border-slate-300 rounded-md px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#059669]"
              >
                {categories.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-600 text-sm font-medium mb-1">Duración (min)</label>
              <input
                type="number"
                min="1"
                value={meta.duration}
                onChange={e => onChangeMeta(prev => ({ ...prev, duration: Number(e.target.value) }))}
                className="w-full bg-white border border-slate-300 rounded-md px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#059669]"
              />
            </div>
            <div>
              <label className="block text-slate-600 text-sm font-medium mb-1">Modalidad</label>
              <div className="flex bg-slate-100 border border-slate-200 rounded-md p-1 h-[42px]">
                {(['Universal', 'F7', 'F11'] as const).map(mod => (
                  <button
                    key={mod}
                    type="button"
                    onClick={() => onChangeMeta(prev => ({ ...prev, modality: mod }))}
                    className={`flex-1 text-xs rounded-md font-bold transition-colors cursor-pointer ${
                      meta.modality === mod ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {mod === 'Universal' ? 'Univ' : mod}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {hasClub && (
            <div>
              <label className="block text-slate-600 text-sm font-medium mb-1.5">
                Visibilidad ({clubName || 'Mi Club'})
              </label>
              <div className="grid grid-cols-2 gap-2 bg-slate-100 border border-slate-200 rounded-md p-1">
                <button
                  type="button"
                  onClick={() => onChangeMeta(prev => ({ ...prev, visibility: 'private' }))}
                  className={`h-8 rounded text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                    visibility === 'private' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  <Lock className="w-3.5 h-3.5" /> Privado
                </button>
                <button
                  type="button"
                  onClick={() => onChangeMeta(prev => ({ ...prev, visibility: 'club' }))}
                  className={`h-8 rounded text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                    visibility === 'club' ? 'bg-white text-[#059669] shadow-xs' : 'text-slate-600'
                  }`}
                >
                  <Shield className="w-3.5 h-3.5" /> Mi Club
                </button>
              </div>
            </div>
          )}

          <div>
            <label className="block text-slate-600 text-sm font-medium mb-1">Notas / Explicación</label>
            <textarea
              value={meta.notes}
              onChange={e => onChangeMeta(prev => ({ ...prev, notes: e.target.value }))}
              className="w-full bg-white border border-slate-300 rounded-md px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#059669] resize-none h-24"
              placeholder="Describe el desarrollo, objetivos, reglas y variantes de la tarea..."
            />
          </div>
        </div>

        {meta.id ? (
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => onConfirm('overwrite')}
              disabled={!meta.title.trim() || meta.duration < 1 || isSaving}
              className="w-full py-2.5 rounded-md bg-[#059669] text-white font-semibold disabled:opacity-50 hover:bg-[#047857] flex items-center justify-center gap-2 cursor-pointer"
            >
              {isSaving ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Sobrescribir actual'}
            </button>
            <button
              type="button"
              onClick={() => onConfirm('copy')}
              disabled={!meta.title.trim() || meta.duration < 1 || isSaving}
              className="w-full py-2.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700 font-semibold disabled:opacity-50 hover:bg-emerald-100 flex items-center justify-center gap-2 cursor-pointer"
            >
              {isSaving ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Guardar como nuevo ejercicio'}
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => onConfirm('overwrite')}
            disabled={!meta.title.trim() || meta.duration < 1 || isSaving}
            className="w-full py-2.5 rounded-md bg-[#059669] text-white font-semibold disabled:opacity-50 hover:bg-[#047857] flex items-center justify-center gap-2 cursor-pointer"
          >
            {isSaving ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Guardar Ejercicio'}
          </button>
        )}
      </div>
    </div>
  );
};
