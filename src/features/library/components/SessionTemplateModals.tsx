import React from 'react';
import { AlertTriangle, X } from 'lucide-react';
import {
  DayOccupationInfo,
  SessionTemplate,
} from '../../planner/services/sessionLibraryService';

interface SessionTemplateModalsProps {
  previewTemplate: SessionTemplate | null;
  applyTargetTemplate: SessionTemplate | null;
  targetDateKey: string;
  occupation: DayOccupationInfo;
  applying: boolean;
  onClosePreview: () => void;
  onCloseApply: () => void;
  onChangeTargetDate: (dateKey: string) => void;
  onConfirmApply: (e: React.FormEvent) => void;
}

export const SessionTemplateModals: React.FC<SessionTemplateModalsProps> = ({
  previewTemplate,
  applyTargetTemplate,
  targetDateKey,
  occupation,
  applying,
  onClosePreview,
  onCloseApply,
  onChangeTargetDate,
  onConfirmApply,
}) => {
  return (
    <>
      {previewTemplate && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={onClosePreview}
        >
          <div
            className="w-full max-w-lg bg-white border border-slate-200 rounded-xl shadow-xl p-5 max-h-[85vh] overflow-y-auto text-slate-900"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2 mb-3">
              <div>
                <span className="text-[11px] font-semibold text-[#059669]">
                  {previewTemplate.microcycleTag} · {previewTemplate.intensity}
                </span>
                <h3 className="text-[16px] font-semibold text-slate-900 mt-0.5">
                  {previewTemplate.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={onClosePreview}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {previewTemplate.material && (
              <p className="text-[12px] text-slate-600 mb-3">
                <strong>Material:</strong> {previewTemplate.material}
              </p>
            )}
            <div className="space-y-3">
              {previewTemplate.phases.map(p => (
                <div key={p.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="text-[12px] font-semibold text-slate-800 mb-1.5">
                    {p.title} ({p.exercises?.length || 0} tareas)
                  </div>
                  {(p.exercises || []).length === 0 ? (
                    <p className="text-[11px] text-slate-400">Sin tareas en esta fase</p>
                  ) : (
                    <ul className="space-y-1 text-[11.5px] text-slate-600">
                      {p.exercises.map(ex => (
                        <li key={ex.localId || ex.id} className="flex items-center justify-between gap-2">
                          <span className="truncate">• {ex.title}</span>
                          <span className="font-mono tabular-nums text-slate-500 shrink-0">
                            {ex.duration || 15} min
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {applyTargetTemplate && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={onCloseApply}
        >
          <div
            className="w-full max-w-md bg-white border border-slate-200 rounded-xl shadow-xl p-5 text-slate-900"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-[15px] font-semibold text-slate-900">
                Aplicar Plantilla al Calendario
              </h3>
              <button
                type="button"
                onClick={onCloseApply}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-[12px] text-slate-600 mb-3">
              Se cargará <strong>{applyTargetTemplate.title}</strong> con asistencia limpia.
            </p>
            <form onSubmit={onConfirmApply} className="space-y-3 text-[12px]">
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Fecha destino
                </label>
                <input
                  type="date"
                  required
                  value={targetDateKey}
                  onChange={e => onChangeTargetDate(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white font-mono text-slate-900 focus:outline-none focus:border-[#059669]"
                />
              </div>
              {occupation.occupied && (
                <div className="p-3 rounded-lg bg-amber-50 border border-amber-300 text-amber-900 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div className="text-[11.5px]">
                    <p className="font-semibold">Fecha ocupada ({occupation.label}).</p>
                    <p>Si continúas, se sobrescribirá la sesión de esa fecha.</p>
                  </div>
                </div>
              )}
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={onCloseApply}
                  className="h-9 px-3.5 rounded-lg border border-slate-200 text-slate-700 font-medium cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={applying}
                  className="h-9 px-4 rounded-lg bg-[#059669] hover:bg-emerald-700 text-white font-semibold cursor-pointer disabled:opacity-50"
                >
                  {applying
                    ? 'Aplicando...'
                    : occupation.occupied
                    ? 'Sobrescribir y Abrir'
                    : 'Aplicar y Abrir Sesión'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
