import React from 'react';
import { ArrowLeft, FileDown, FileText, Goal, Loader2, Maximize, Minimize, Redo, Trash2, Undo } from 'lucide-react';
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
  onExit?: () => void;
  onChangeTitle: (title: string) => void;
  onChangePitchType: (next: PitchType) => void;
  onUndo: () => void;
  onRedo: () => void;
  onRequestClear: () => void;
  onToggleNotes: () => void;
  onExportPdf: () => void;
  onRequestSave: () => void;
  onToggleFullscreen: () => void;
}

export const TacticalBoardHeader: React.FC<TacticalBoardHeaderProps> = ({
  title,
  pitchType,
  canUndo,
  canRedo,
  hasNotes,
  isNotesOpen,
  isPdfLoading,
  isFullscreen,
  onExit,
  onChangeTitle,
  onChangePitchType,
  onUndo,
  onRedo,
  onRequestClear,
  onToggleNotes,
  onExportPdf,
  onRequestSave,
  onToggleFullscreen,
}) => {
  return (
    <header className="h-11 shrink-0 bg-white border-b border-slate-200 px-3 flex items-center justify-between gap-2 z-30">
      <div className="flex items-center gap-2 min-w-0">
        {onExit && (
          <>
            <button type="button" onClick={onExit} className="h-7 px-2.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer">
              <ArrowLeft className="w-3.5 h-3.5" /> <span>Volver</span>
            </button>
            <div className="w-px h-5 bg-slate-200 shrink-0" />
          </>
        )}
        <div className="w-6 h-6 rounded bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0">
          <Goal className="w-3.5 h-3.5 text-[#059669]" />
        </div>
        <input
          type="text"
          value={title}
          onChange={e => onChangeTitle(e.target.value)}
          placeholder="Pizarra Táctica — Título"
          aria-label="Título del ejercicio"
          className="h-7 px-2 rounded-md bg-transparent hover:bg-slate-50 focus:bg-white border border-transparent focus:border-slate-300 text-xs sm:text-sm font-bold text-slate-900 placeholder:text-slate-400 focus:outline-none truncate w-[110px] sm:w-[190px] md:w-[220px]"
        />
        <PitchTypeSegmentedSwitch value={pitchType} onChange={onChangePitchType} compact />
      </div>

      <div className="flex items-center gap-1.5 shrink-0 overflow-x-auto [&::-webkit-scrollbar]:hidden">
        <button type="button" onClick={onUndo} disabled={!canUndo} className="h-7 px-2 bg-white text-slate-700 rounded-md text-xs font-semibold hover:bg-slate-50 border border-slate-200 flex items-center gap-1 shrink-0 cursor-pointer disabled:opacity-40" title="Deshacer (Ctrl+Z)">
          <Undo className="w-3.5 h-3.5" /> <span className="hidden lg:inline">Deshacer</span>
        </button>
        <button type="button" onClick={onRedo} disabled={!canRedo} className="h-7 px-2 bg-white text-slate-700 rounded-md text-xs font-semibold hover:bg-slate-50 border border-slate-200 flex items-center gap-1 shrink-0 cursor-pointer disabled:opacity-40" title="Rehacer (Ctrl+Y)">
          <Redo className="w-3.5 h-3.5" /> <span className="hidden xl:inline">Rehacer</span>
        </button>
        <button type="button" onClick={onRequestClear} className="h-7 px-2 bg-white text-slate-700 rounded-md text-xs font-semibold hover:bg-red-50 hover:text-red-600 hover:border-red-200 border border-slate-200 flex items-center gap-1 shrink-0 cursor-pointer" title="Limpiar Pizarra">
          <Trash2 className="w-3.5 h-3.5" /> <span className="hidden lg:inline">Limpiar</span>
        </button>
        <button type="button" onClick={onToggleNotes} className={`relative h-7 px-2.5 rounded-md text-xs font-semibold border flex items-center gap-1 shrink-0 cursor-pointer ${isNotesOpen ? 'bg-emerald-50 text-emerald-700 border-emerald-300' : 'bg-white text-slate-700 hover:bg-slate-50 border-slate-200'}`}>
          <FileText className="w-3.5 h-3.5" /> <span>Notas</span>
          {hasNotes && <span className="w-1.5 h-1.5 rounded-full bg-[#059669]" />}
        </button>
        <button type="button" onClick={onExportPdf} disabled={isPdfLoading} className="h-7 px-2.5 bg-white text-slate-700 rounded-md text-xs font-semibold hover:bg-slate-50 border border-slate-200 flex items-center gap-1 disabled:opacity-50 shrink-0 cursor-pointer">
          {isPdfLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileDown className="w-3.5 h-3.5" />}
          <span>{isPdfLoading ? 'PDF…' : 'PDF'}</span>
        </button>
        <button type="button" onClick={onRequestSave} className="h-7 px-3 bg-[#059669] text-white text-xs rounded-md font-semibold hover:bg-[#047857] border border-[#059669] shrink-0 cursor-pointer shadow-xs">
          Guardar
        </button>
        <button type="button" onClick={onToggleFullscreen} className={`h-7 px-2.5 rounded-md text-xs font-semibold border flex items-center gap-1 shrink-0 cursor-pointer ${isFullscreen ? 'bg-emerald-50 text-emerald-700 border-emerald-300' : 'bg-white text-slate-700 hover:bg-slate-50 border-slate-200'}`}>
          {isFullscreen ? <Minimize className="w-3.5 h-3.5" /> : <Maximize className="w-3.5 h-3.5" />}
          <span className="hidden md:inline">{isFullscreen ? 'Salir' : 'Pantalla Completa'}</span>
        </button>
      </div>
    </header>
  );
};
