import React from 'react';
import { BookmarkPlus, Check, Edit2, FileDown, Loader2, Paintbrush, Trash2, Video } from 'lucide-react';

interface ExerciseCardFooterProps {
  variant: 'private' | 'club' | 'community';
  hasAnimation: boolean;
  isExportingVideo: boolean;
  exportProgress: number;
  isBusyVideo: boolean;
  isExportingPdf: boolean;
  isCloning?: boolean;
  isCloned?: boolean;
  onOpenInBoard: () => void;
  onExportVideo: () => void;
  onExportPdf: () => void;
  onCloneToPrivate?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
}

export const ExerciseCardFooter: React.FC<ExerciseCardFooterProps> = ({
  variant,
  hasAnimation,
  isExportingVideo,
  exportProgress,
  isBusyVideo,
  isExportingPdf,
  isCloning,
  isCloned,
  onOpenInBoard,
  onExportVideo,
  onExportPdf,
  onCloneToPrivate,
  onEdit,
  onDelete,
}) => {
  if (variant === 'community' || variant === 'club') {
    return (
      <div className="border-t border-slate-200 bg-slate-50 p-2 space-y-1.5">
        {onCloneToPrivate && (
          <button
            type="button"
            onClick={onCloneToPrivate}
            disabled={isCloning}
            className={`w-full h-8 px-3 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              isCloned
                ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                : 'bg-[#059669] hover:bg-[#047857] text-white shadow-xs'
            }`}
          >
            {isCloning ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : isCloned ? <Check className="w-3.5 h-3.5" /> : <BookmarkPlus className="w-3.5 h-3.5" />}
            <span>{isCloned ? 'Guardado en Mis Ejercicios' : 'Guardar en Mis Ejercicios'}</span>
          </button>
        )}
        <div className="grid grid-cols-3 gap-1.5">
          <button type="button" onClick={onOpenInBoard} className="h-8 px-2 rounded-md bg-white hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 text-slate-700 hover:text-emerald-800 text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer">
            <Paintbrush className="w-3 h-3 text-[#059669]" /> <span>Pizarra</span>
          </button>
          <button type="button" onClick={onExportVideo} disabled={!hasAnimation || isBusyVideo} className="h-8 px-2 rounded-md bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-[11px] font-semibold flex items-center justify-center gap-1 disabled:opacity-45 cursor-pointer">
            {isExportingVideo ? <Loader2 className="w-3 h-3 animate-spin text-[#059669]" /> : <Video className="w-3 h-3 text-[#059669]" />}
            <span>{isExportingVideo ? `${exportProgress}%` : 'MP4'}</span>
          </button>
          <button type="button" onClick={onExportPdf} disabled={isExportingPdf} className="h-8 px-2 rounded-md bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-[11px] font-semibold flex items-center justify-center gap-1 disabled:opacity-45 cursor-pointer">
            {isExportingPdf ? <Loader2 className="w-3 h-3 animate-spin text-[#059669]" /> : <FileDown className="w-3 h-3 text-slate-600" />}
            <span>PDF</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-5 border-t border-slate-200 bg-slate-50">
      <button type="button" onClick={onOpenInBoard} className="flex flex-col items-center justify-center gap-0.5 py-2 text-slate-600 hover:text-[#059669] hover:bg-emerald-50/70 border-r border-slate-200 cursor-pointer" title="Abrir en Pizarra Táctica">
        <Paintbrush className="w-3.5 h-3.5" /> <span className="text-[10px] font-semibold">Pizarra</span>
      </button>
      <button type="button" onClick={onExportVideo} disabled={!hasAnimation || isBusyVideo} className="flex flex-col items-center justify-center gap-0.5 py-2 text-slate-600 hover:text-[#059669] hover:bg-slate-100 border-r border-slate-200 disabled:opacity-40 cursor-pointer">
        {isExportingVideo ? <Loader2 className="w-3.5 h-3.5 animate-spin text-[#059669]" /> : <Video className="w-3.5 h-3.5" />}
        <span className="text-[10px] font-semibold">{isExportingVideo ? `${exportProgress}%` : 'MP4'}</span>
      </button>
      <button type="button" onClick={onExportPdf} disabled={isExportingPdf} className="flex flex-col items-center justify-center gap-0.5 py-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 border-r border-slate-200 disabled:opacity-40 cursor-pointer">
        {isExportingPdf ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileDown className="w-3.5 h-3.5" />}
        <span className="text-[10px] font-semibold">PDF</span>
      </button>
      {onEdit && (
        <button type="button" onClick={onEdit} className="flex flex-col items-center justify-center gap-0.5 py-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 border-r border-slate-200 cursor-pointer" title="Editar detalles">
          <Edit2 className="w-3.5 h-3.5" /> <span className="text-[10px] font-semibold">Editar</span>
        </button>
      )}
      {onDelete && (
        <button type="button" onClick={onDelete} className="flex flex-col items-center justify-center gap-0.5 py-2 text-slate-500 hover:text-red-600 hover:bg-red-50 cursor-pointer" title="Eliminar ejercicio">
          <Trash2 className="w-3.5 h-3.5" /> <span className="text-[10px] font-semibold">Borrar</span>
        </button>
      )}
    </div>
  );
};
