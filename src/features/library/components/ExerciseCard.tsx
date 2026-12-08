import React from 'react';
import { Eye, FileText, Film, Globe, Lock, Paintbrush, Ruler, Shield, Users } from 'lucide-react';
import { Exercise } from '../../../context/SessionContext';
import { getOrRenderExerciseThumbnail } from '../../../services/tacticalThumbnail';
import { resolveExercisePitchType } from '../../tactical-board/utils/pitchGeometry';
import { ExerciseCardFooter } from './ExerciseCardFooter';

interface ExerciseCardProps {
  key?: React.Key;
  exercise: Exercise;
  variant: 'private' | 'club' | 'community';
  hasClub?: boolean;
  isOwned?: boolean;
  categoryLabel: string;
  categoryBadgeClass: string;
  isExportingVideo: boolean;
  exportProgress: number;
  isBusyVideo: boolean;
  isExportingPdf: boolean;
  isCloning?: boolean;
  isCloned?: boolean;
  onPreview: () => void;
  onOpenInBoard: () => void;
  onExportVideo: () => void;
  onExportPdf: () => void;
  onCloneToPrivate?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  onToggleShare?: () => void;
  onChangeVisibility?: (visibility: 'private' | 'club') => void;
}

export const ExerciseCard: React.FC<ExerciseCardProps> = ({
  exercise,
  variant,
  hasClub = false,
  isOwned = true,
  categoryLabel,
  categoryBadgeClass,
  isExportingVideo,
  exportProgress,
  isBusyVideo,
  isExportingPdf,
  isCloning,
  isCloned,
  onPreview,
  onOpenInBoard,
  onExportVideo,
  onExportPdf,
  onCloneToPrivate,
  onEdit,
  onDelete,
  onToggleShare,
  onChangeVisibility,
}) => {
  const thumbUrl = getOrRenderExerciseThumbnail(exercise);
  const isHalfPitch = resolveExercisePitchType(exercise) === 'half';
  const framesCount = exercise.scenes?.length || exercise.frames?.length || 0;
  const hasAnimation = framesCount > 1;
  const duration = exercise.duration || exercise.durationMin;
  const formatBadge = exercise.format || (exercise.modality && exercise.modality !== 'Universal' ? exercise.modality : 'Ambos');
  const summaryText = exercise.description || exercise.notes || '';
  const isClubVisible = exercise.visibility === 'club';

  return (
    <article className="group flex flex-col bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs hover:border-emerald-300 hover:shadow-sm transition-all">
      <button
        type="button"
        onClick={onPreview}
        className="relative w-full aspect-[105/68] bg-[#14532d] overflow-hidden border-b border-slate-200 cursor-pointer text-left shrink-0"
        title="Previsualizar diagrama y animación"
      >
        {thumbUrl ? (
          <img
            src={thumbUrl}
            alt={exercise.title}
            className={`w-full h-full ${isHalfPitch ? 'object-contain' : 'object-cover'} group-hover:scale-[1.02] transition-transform duration-200`}
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-[#15803d]/90 text-white/80 text-[11px] font-medium gap-1">
            <Paintbrush className="w-4 h-4" /> <span>Sin diagrama guardado</span>
          </div>
        )}

        <div className="absolute top-2 left-2 right-2 flex items-center justify-between gap-1.5 pointer-events-none">
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold shadow-xs ${
              exercise.isCommunityOfficial
                ? 'bg-emerald-600/95 text-white'
                : isClubVisible
                ? 'bg-[#059669]/95 text-white'
                : exercise.isSharedToCommunity
                ? 'bg-blue-600/95 text-white'
                : 'bg-slate-900/80 text-white'
            }`}
          >
            {exercise.isCommunityOfficial ? (
              <><Globe className="w-2.5 h-2.5" /> <span>Oficial AM</span></>
            ) : isClubVisible ? (
              <><Shield className="w-2.5 h-2.5" /> <span>Mi Club</span></>
            ) : exercise.isSharedToCommunity ? (
              <><Globe className="w-2.5 h-2.5" /> <span>Compartido</span></>
            ) : (
              <><Lock className="w-2.5 h-2.5" /> <span>Privado</span></>
            )}
          </span>

          <div className="flex items-center gap-1">
            {isHalfPitch && (
              <span className="px-1.5 py-0.5 rounded bg-emerald-900/85 text-emerald-200 text-[9.5px] font-mono font-bold">
                1/2
              </span>
            )}
            {hasAnimation && (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-900/80 text-emerald-300 text-[10px] font-mono font-semibold">
                <Film className="w-2.5 h-2.5" /> {framesCount}f
              </span>
            )}
            <span className="px-1.5 py-0.5 rounded bg-white/95 text-slate-800 text-[10px] font-mono font-bold shadow-xs">{formatBadge}</span>
          </div>
        </div>

        <div className="absolute inset-0 bg-slate-900/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
          <span className="px-2.5 py-1 rounded-md bg-white/95 text-slate-900 text-[11px] font-semibold shadow-sm flex items-center gap-1">
            <Eye className="w-3.5 h-3.5 text-[#059669]" /> Vista previa
          </span>
        </div>
      </button>

      <div className="p-3.5 flex-1 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <span className={`font-mono text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded border ${categoryBadgeClass}`}>{categoryLabel}</span>
          {duration && <span className="font-mono text-[11px] font-semibold text-slate-600 bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded">{duration}&apos;</span>}
        </div>

        <h3 className="text-[14px] font-bold text-slate-900 leading-snug line-clamp-2">{exercise.title || 'Sin Título'}</h3>

        {(exercise.dimensions || exercise.playersCount) && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 font-medium">
            {exercise.dimensions && <span className="inline-flex items-center gap-1"><Ruler className="w-3 h-3 text-slate-400" /> {exercise.dimensions}</span>}
            {exercise.playersCount && <span className="inline-flex items-center gap-1"><Users className="w-3 h-3 text-slate-400" /> {exercise.playersCount}</span>}
          </div>
        )}

        {summaryText && (
          <p className="text-[12px] text-slate-600 line-clamp-2 flex items-start gap-1.5 leading-relaxed">
            <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" /> <span>{summaryText}</span>
          </p>
        )}

        <div className="mt-auto pt-2 flex flex-wrap items-center justify-between gap-1.5 border-t border-slate-100">
          <span className="text-[10.5px] font-medium text-slate-400 truncate">
            {exercise.authorName || (variant === 'private' ? 'Tu biblioteca privada' : variant === 'club' ? 'Entrenador del Club' : 'AM Manager · Metodología')}
          </span>
          <div className="flex items-center gap-1 shrink-0">
            {hasClub && isOwned && onChangeVisibility && !exercise.isCommunityOfficial && (
              <button
                type="button"
                onClick={() => onChangeVisibility(isClubVisible ? 'private' : 'club')}
                className={`px-2 py-0.5 rounded text-[10px] font-semibold border flex items-center gap-1 cursor-pointer ${
                  isClubVisible ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100' : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
                title={isClubVisible ? 'Compartido en Mi Club (clic para pasar a Privado)' : 'Compartir con Mi Club'}
              >
                {isClubVisible ? <Shield className="w-2.5 h-2.5" /> : <Lock className="w-2.5 h-2.5" />}
                <span>{isClubVisible ? 'En Club' : 'Enviar a Club'}</span>
              </button>
            )}
            {variant === 'private' && onToggleShare && !exercise.isCommunityOfficial && (
              <button
                type="button"
                onClick={onToggleShare}
                className={`px-2 py-0.5 rounded text-[10px] font-semibold border flex items-center gap-1 cursor-pointer ${
                  exercise.isSharedToCommunity ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-slate-50 text-slate-500 border-slate-200 hover:text-slate-800'
                }`}
              >
                <Globe className="w-2.5 h-2.5" /> <span>{exercise.isSharedToCommunity ? 'Común' : 'Comunidad'}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      <ExerciseCardFooter
        variant={variant} hasAnimation={hasAnimation} isExportingVideo={isExportingVideo} exportProgress={exportProgress}
        isBusyVideo={isBusyVideo} isExportingPdf={isExportingPdf} isCloning={isCloning} isCloned={isCloned}
        onOpenInBoard={onOpenInBoard} onExportVideo={onExportVideo} onExportPdf={onExportPdf}
        onCloneToPrivate={onCloneToPrivate} onEdit={onEdit} onDelete={onDelete}
      />
    </article>
  );
};
