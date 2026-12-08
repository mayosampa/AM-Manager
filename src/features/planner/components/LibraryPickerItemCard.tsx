import React from 'react';
import { BookmarkPlus, Check, Clock, Plus, Ruler, Users } from 'lucide-react';
import { Exercise } from '../../../context/SessionContext';
import { getOrRenderExerciseThumbnail } from '../../../services/tacticalThumbnail';
import { resolveExercisePitchType } from '../../tactical-board/utils/pitchGeometry';

interface LibraryPickerItemCardProps {
  exercise: Exercise;
  showCloneButton: boolean;
  isCloned?: boolean;
  onSelect: () => void;
  onCloneToPrivate?: () => void;
}

export const LibraryPickerItemCard: React.FC<LibraryPickerItemCardProps> = ({
  exercise,
  showCloneButton,
  isCloned = false,
  onSelect,
  onCloneToPrivate,
}) => {
  const thumb = getOrRenderExerciseThumbnail(exercise);
  const isHalfPitch = resolveExercisePitchType(exercise) === 'half';
  const duration = exercise.duration || exercise.durationMin || 20;
  const fmt = exercise.format || (exercise.modality !== 'Universal' ? exercise.modality : 'Ambos');

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-3 flex gap-3 hover:border-emerald-300 transition-colors shadow-xs">
      <div className="w-28 h-20 rounded-md bg-[#14532d] overflow-hidden border border-slate-200 shrink-0">
        {thumb ? (
          <img src={thumb} alt={exercise.title} className={`w-full h-full ${isHalfPitch ? 'object-contain' : 'object-cover'}`} loading="lazy" />
        ) : null}
      </div>
      <div className="flex-1 min-w-0 flex flex-col justify-between gap-1.5">
        <div>
          <div className="flex items-center justify-between gap-1.5 mb-0.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#059669] truncate">
              {exercise.category} · {fmt}
            </span>
            <span className="inline-flex items-center gap-0.5 text-[10px] font-mono font-semibold text-slate-500 shrink-0">
              <Clock className="w-3 h-3" /> {duration}&apos;
            </span>
          </div>
          <h4 className="text-xs font-bold text-slate-900 line-clamp-2 leading-snug">{exercise.title}</h4>
          {(exercise.dimensions || exercise.playersCount) && (
            <div className="flex flex-wrap gap-2 mt-1 text-[10px] text-slate-500">
              {exercise.dimensions && <span className="inline-flex items-center gap-0.5"><Ruler className="w-2.5 h-2.5" /> {exercise.dimensions}</span>}
              {exercise.playersCount && <span className="inline-flex items-center gap-0.5"><Users className="w-2.5 h-2.5" /> {exercise.playersCount}</span>}
            </div>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onSelect}
            className="h-7 px-2.5 rounded-md bg-[#059669] hover:bg-[#047857] text-white text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-colors"
          >
            <Plus className="w-3.5 h-3.5" /> <span>Añadir a fase</span>
          </button>
          {showCloneButton && onCloneToPrivate && (
            <button
              type="button"
              onClick={onCloneToPrivate}
              className={`h-7 px-2 rounded-md border text-[10.5px] font-semibold flex items-center gap-1 cursor-pointer transition-colors ${
                isCloned
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
              title="Guardar copia privada en Mis Ejercicios"
            >
              {isCloned ? <Check className="w-3 h-3" /> : <BookmarkPlus className="w-3 h-3" />}
              <span>{isCloned ? 'Clonado' : 'Clonar'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
