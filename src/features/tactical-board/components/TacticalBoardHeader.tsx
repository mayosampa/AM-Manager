import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft, ChevronDown, FileDown, FileText, Goal, Loader2, Maximize, Minimize, Redo, Trash2, Undo, Video,
} from 'lucide-react';
import type { PitchType } from '../../../types';
import { PitchTypeSegmentedSwitch } from './PitchTypeSegmentedSwitch';

interface TacticalBoardHeaderProps {
  title: string;
  pitchType: PitchType;
  canUndo: boolean;
  canRedo: boolean;
  hasNotes: boolean;
  isNotesOpen: boolean;
  isPdfLoading: boolean;
  isFullscreen: boolean;
  canExportVideo?: boolean;
  videoExportProgress?: number | null;
  onExit?: () => void;
  onChangeTitle: (title: string) => void;
  onChangePitchType: (next: PitchType) => void;
  onUndo: () => void;
  onRedo: () => void;
  onRequestClear: () => void;
  onToggleNotes: () => void;
  onExportPdf: () => void;
  onExportVideo?: () => void;
  onRequestSave: () => void;
  onToggleFullscreen: () => void;
}

export const TacticalBoardHeader: React.FC<TacticalBoardHeaderProps> = ({
  title, pitchType, canUndo, canRedo, hasNotes, isNotesOpen, isPdfLoading, isFullscreen,
  canExportVideo = false, videoExportProgress = null, onExit, onChangeTitle, onChangePitchType,
  onUndo, onRedo, onRequestClear, onToggleNotes, onExportPdf, onExportVideo, onRequestSave, onToggleFullscreen,
}) => {
  const [exportOpen, setExportOpen] = useState(false);
  const exportMenuRef = useRef<HTMLDivElement>(null);
  const isRecording = videoExportProgress !== null && videoExportProgress !== undefined;

  useEffect(() => {
    if (!exportOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target as Node)) setExportOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [exportOpen]);

  return (
    <header className="h-11 shrink-0 bg-white border-b border-slate-200 px-2 sm:px-3 flex items-center justify-between gap-1.5 sm:gap-2 z-30">
      <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
        {onExit && (
          <>
            <button type="button" onClick={onExit} className="h-7 px-2 sm:px-2.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold flex items-center gap-1 shrink-0 cursor-pointer">
              <ArrowLeft className="w-3.5 h-3.5" /> <span>Volver</span>
            </button>
            <div className="w-px h-5 bg-slate-200 shrink-0 hidden sm:block" />
          </>
        )}
        <div className="w-6 h-6 rounded bg-emerald-50 border border-emerald-200 hidden sm:flex items-center justify-center shrink-0">
          <Goal className="w-3.5 h-3.5 text-[#059669]" />
        </div>
        <input
          type="text"
          value={title}
          onChange={e => onChangeTitle(e.target.value)}
          placeholder="Pizarra — Título"
          aria-label="Título del ejercicio"
          className="h-7 px-1.5 sm:px-2 rounded-md bg-transparent hover:bg-slate-50 focus:bg-white border border-transparent focus:border-slate-300 text-xs sm:text-sm font-bold text-slate-900 placeholder:text-slate-400 focus:outline-none truncate max-w-[130px] sm:max-w-[240px] w-[96px] sm:w-[190px]"
        />
        <PitchTypeSegmentedSwitch value={pitchType} onChange={onChangePitchType} compact />
      </div>

      <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
        <button type="button" onClick={onUndo} disabled={!canUndo} className="h-7 px-1.5 sm:px-2 bg-white text-slate-700 rounded-md text-xs font-semibold hover:bg-slate-50 border border-slate-200 flex items-center gap-1 shrink-0 cursor-pointer disabled:opacity-40" title="Deshacer (Ctrl+Z)">
          <Undo className="w-3.5 h-3.5" /> <span className="hidden lg:inline">Deshacer</span>
        </button>
        <button type="button" onClick={onRedo} disabled={!canRedo} className="h-7 px-2 bg-white text-slate-700 rounded-md text-xs font-semibold hover:bg-slate-50 border border-slate-200 hidden lg:flex items-center gap-1 shrink-0 cursor-pointer disabled:opacity-40" title="Rehacer (Ctrl+Y)">
          <Redo className="w-3.5 h-3.5" /> <span className="hidden xl:inline">Rehacer</span>
        </button>
        <button type="button" onClick={onRequestClear} className="h-7 px-1.5 sm:px-2 bg-white text-slate-700 rounded-md text-xs font-semibold hover:bg-red-50 hover:text-red-600 hover:border-red-200 border border-slate-200 flex items-center gap-1 shrink-0 cursor-pointer" title="Limpiar Pizarra">
          <Trash2 className="w-3.5 h-3.5" /> <span className="hidden lg:inline">Limpiar</span>
        </button>
        <button type="button" onClick={onToggleNotes} className={`relative h-7 px-2 rounded-md text-xs font-semibold border hidden sm:flex items-center gap-1 shrink-0 cursor-pointer ${isNotesOpen ? 'bg-emerald-50 text-emerald-700 border-emerald-300' : 'bg-white text-slate-700 hover:bg-slate-50 border-slate-200'}`} title="Notas">
          <FileText className="w-3.5 h-3.5" /> <span className="hidden md:inline">Notas</span>
          {hasNotes && <span className="w-1.5 h-1.5 rounded-full bg-[#059669]" />}
        </button>

        <div ref={exportMenuRef} className="relative md:hidden">
          <button
            type="button"
            onClick={() => setExportOpen(v => !v)}
            className="h-7 px-2 bg-white text-slate-700 rounded-md text-xs font-semibold hover:bg-slate-50 border border-slate-200 flex items-center gap-1 shrink-0 cursor-pointer"
          >
            {isPdfLoading || isRecording ? <Loader2 className="w-3.5 h-3.5 animate-spin text-[#059669]" /> : <FileDown className="w-3.5 h-3.5" />}
            <span>Exportar</span>
            <ChevronDown className="w-3 h-3 text-slate-400" />
          </button>
          {exportOpen && (
            <div className="absolute right-0 top-full mt-1 z-50 w-44 bg-white border border-slate-200 rounded-lg shadow-lg py-1">
              <button type="button" disabled={isPdfLoading} onClick={() => { setExportOpen(false); onExportPdf(); }} className="w-full px-3 py-2 text-left text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer disabled:opacity-50">
                <FileDown className="w-3.5 h-3.5 text-[#059669]" /> <span>{isPdfLoading ? 'Generando PDF…' : 'Ficha PDF'}</span>
              </button>
              {onExportVideo && (
                <button type="button" disabled={isRecording || !canExportVideo} onClick={() => { setExportOpen(false); onExportVideo(); }} className="w-full px-3 py-2 text-left text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer disabled:opacity-45">
                  <Video className="w-3.5 h-3.5 text-[#059669]" />
                  <span>{isRecording ? `Vídeo ${Math.round((videoExportProgress ?? 0) * 100)}%` : 'Vídeo .mp4'}</span>
                </button>
              )}
              <button type="button" onClick={() => { setExportOpen(false); onToggleNotes(); }} className="w-full px-3 py-2 text-left text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-2 sm:hidden cursor-pointer border-t border-slate-100">
                <FileText className="w-3.5 h-3.5 text-slate-500" /> <span>Notas del ejercicio</span>
              </button>
            </div>
          )}
        </div>

        <button type="button" onClick={onExportPdf} disabled={isPdfLoading} className="hidden md:flex h-7 px-2.5 bg-white text-slate-700 rounded-md text-xs font-semibold hover:bg-slate-50 border border-slate-200 items-center gap-1 disabled:opacity-50 shrink-0 cursor-pointer">
          {isPdfLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileDown className="w-3.5 h-3.5" />}
          <span>{isPdfLoading ? 'PDF…' : 'PDF'}</span>
        </button>

        <button type="button" onClick={onRequestSave} className="h-7 px-2.5 sm:px-3 bg-[#059669] text-white text-xs rounded-md font-semibold hover:bg-[#047857] border border-[#059669] shrink-0 cursor-pointer shadow-xs">
          Guardar
        </button>
        <button type="button" onClick={onToggleFullscreen} className={`h-7 px-2 rounded-md text-xs font-semibold border flex items-center gap-1 shrink-0 cursor-pointer ${isFullscreen ? 'bg-emerald-50 text-emerald-700 border-emerald-300' : 'bg-white text-slate-700 hover:bg-slate-50 border-slate-200'}`} title="Pantalla Completa">
          {isFullscreen ? <Minimize className="w-3.5 h-3.5" /> : <Maximize className="w-3.5 h-3.5" />}
          <span className="hidden lg:inline">{isFullscreen ? 'Salir' : 'Pantalla Completa'}</span>
        </button>
      </div>
    </header>
  );
};
