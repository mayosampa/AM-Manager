import React, { useEffect, useState } from 'react';
import { BookmarkPlus, X } from 'lucide-react';
import { SessionIntensity } from '../domain/sessionPlanUtils';
import { MICROCYCLE_TAGS, MicrocycleTag } from '../services/sessionLibraryService';

interface SaveSessionTemplateModalProps {
  isOpen: boolean;
  defaultTitle: string;
  defaultIntensity: SessionIntensity;
  defaultNotes?: string;
  onClose: () => void;
  onSave: (payload: {
    title: string;
    microcycleTag: MicrocycleTag;
    intensity: SessionIntensity;
    notes: string;
  }) => Promise<void> | void;
}

export const SaveSessionTemplateModal: React.FC<SaveSessionTemplateModalProps> = ({
  isOpen,
  defaultTitle,
  defaultIntensity,
  defaultNotes = '',
  onClose,
  onSave,
}) => {
  const [title, setTitle] = useState(defaultTitle);
  const [microcycleTag, setMicrocycleTag] = useState<MicrocycleTag>('General');
  const [intensity, setIntensity] = useState<SessionIntensity>(defaultIntensity);
  const [notes, setNotes] = useState(defaultNotes);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setTitle(defaultTitle || 'Sesión de entrenamiento');
    setIntensity(defaultIntensity || 'Media');
    setNotes(defaultNotes || '');
  }, [isOpen, defaultTitle, defaultIntensity, defaultNotes]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      await onSave({
        title: title.trim(),
        microcycleTag,
        intensity,
        notes: notes.trim(),
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white border border-slate-200 rounded-xl shadow-xl p-5 text-slate-900"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center">
              <BookmarkPlus className="w-4 h-4 text-[#059669]" />
            </div>
            <div>
              <h3 className="text-[15px] font-semibold text-slate-900">
                Guardar Sesión en Biblioteca
              </h3>
              <p className="text-[11px] text-slate-500">
                Reutiliza fases y tareas con diagramas en cualquier fecha
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5 text-[12px]">
          <div>
            <label className="block font-medium text-slate-700 mb-1">
              Título de la plantilla
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="Ej: MD-3 Transición defensa-ataque y finalización"
              className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:border-[#059669]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-slate-700 mb-1">
                Etiqueta Microciclo
              </label>
              <select
                value={microcycleTag}
                onChange={e => setMicrocycleTag(e.target.value as MicrocycleTag)}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:border-[#059669]"
              >
                {MICROCYCLE_TAGS.map(tag => (
                  <option key={tag} value={tag}>
                    {tag}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">
                Intensidad
              </label>
              <select
                value={intensity}
                onChange={e => setIntensity(e.target.value as SessionIntensity)}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:border-[#059669]"
              >
                <option value="Baja">Baja</option>
                <option value="Media">Media</option>
                <option value="Alta">Alta</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">
              Notas metodológicas (opcional)
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="Consignas clave, adaptaciones por espacios o nº de jugadores..."
              className="w-full p-2.5 rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:border-[#059669] resize-none"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-3.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-medium cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving || !title.trim()}
              className="h-9 px-4 rounded-lg bg-[#059669] hover:bg-emerald-700 text-white font-semibold cursor-pointer disabled:opacity-50"
            >
              {saving ? 'Guardando...' : 'Guardar Plantilla'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
