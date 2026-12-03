import React, { useEffect, useState } from 'react';
import { AlertTriangle, CalendarArrowUp, Copy, MoveRight, X } from 'lucide-react';
import { DailyPlan } from '../../../components/TrainingPlanner';
import { formatSpanishLongDate } from '../../../shared/utils/dateFormatters';
import {
  describeDayOccupation,
  resolvePlanKeyForDate,
} from '../services/sessionLibraryService';

interface RescheduleSessionModalProps {
  isOpen: boolean;
  sourceDateKey: string;
  seasonPlan: Record<string, DailyPlan>;
  teamId?: string;
  onClose: () => void;
  onConfirm: (params: {
    targetDateKey: string;
    mode: 'duplicate' | 'move';
  }) => Promise<void> | void;
}

export const RescheduleSessionModal: React.FC<RescheduleSessionModalProps> = ({
  isOpen,
  sourceDateKey,
  seasonPlan,
  teamId,
  onClose,
  onConfirm,
}) => {
  const [targetDateKey, setTargetDateKey] = useState(sourceDateKey);
  const [mode, setMode] = useState<'duplicate' | 'move'>('duplicate');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setTargetDateKey(sourceDateKey);
    setMode('duplicate');
  }, [isOpen, sourceDateKey]);

  if (!isOpen) return null;

  const isSameDay = targetDateKey === sourceDateKey;
  const resolvedTarget = resolvePlanKeyForDate(seasonPlan, targetDateKey, teamId);
  const occupation = !isSameDay
    ? describeDayOccupation(resolvedTarget.day)
    : { occupied: false, kind: 'empty' as const, label: '' };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetDateKey || isSameDay) return;
    setSubmitting(true);
    try {
      await onConfirm({ targetDateKey, mode });
      onClose();
    } finally {
      setSubmitting(false);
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
              <CalendarArrowUp className="w-4 h-4 text-[#059669]" />
            </div>
            <div>
              <h3 className="text-[15px] font-semibold text-slate-900">
                Replanificar Sesión
              </h3>
              <p className="text-[11px] text-slate-500">
                Origen: {formatSpanishLongDate(sourceDateKey)}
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

        <form onSubmit={handleSubmit} className="space-y-4 text-[12px]">
          <div>
            <label className="block font-medium text-slate-700 mb-1">
              Fecha de destino
            </label>
            <input
              type="date"
              required
              value={targetDateKey}
              onChange={e => setTargetDateKey(e.target.value)}
              className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-slate-900 font-mono focus:outline-none focus:border-[#059669]"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setMode('duplicate')}
              className={`p-3 rounded-lg border text-left transition-all cursor-pointer ${
                mode === 'duplicate'
                  ? 'border-[#059669] bg-emerald-50/70'
                  : 'border-slate-200 hover:border-slate-300 bg-white'
              }`}
            >
              <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                <Copy className="w-3.5 h-3.5 text-[#059669]" />
                <span>Duplicar</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                Mantiene la sesión original y crea copia limpia sin asistencia.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setMode('move')}
              className={`p-3 rounded-lg border text-left transition-all cursor-pointer ${
                mode === 'move'
                  ? 'border-[#059669] bg-emerald-50/70'
                  : 'border-slate-200 hover:border-slate-300 bg-white'
              }`}
            >
              <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                <MoveRight className="w-3.5 h-3.5 text-sky-600" />
                <span>Mover</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                Traslada fases y tareas al destino y libera la fecha actual.
              </p>
            </button>
          </div>

          {!isSameDay && occupation.occupied && (
            <div className="p-3 rounded-lg bg-amber-50 border border-amber-300 text-amber-900 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div className="text-[11.5px]">
                <p className="font-semibold">
                  El día seleccionado ya está ocupado ({occupation.label}).
                </p>
                <p className="text-amber-800 mt-0.5">
                  Si confirmas, se sobrescribirán las tareas de entrenamiento en esa fecha.
                </p>
              </div>
            </div>
          )}

          <div className="pt-1 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-3.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-medium cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting || !targetDateKey || isSameDay}
              className="h-9 px-4 rounded-lg bg-[#059669] hover:bg-emerald-700 text-white font-semibold cursor-pointer disabled:opacity-50"
            >
              {submitting
                ? 'Aplicando...'
                : occupation.occupied
                ? `Sobrescribir y ${mode === 'move' ? 'Mover' : 'Duplicar'}`
                : mode === 'move'
                ? 'Mover Sesión'
                : 'Duplicar Sesión'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
