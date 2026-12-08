import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FileDown, Goal, Loader2, Redo, Trash2, Undo, X } from 'lucide-react';
import { useBoardManager } from '../controllers/useBoardManager';
import { usePitchAspectRatioSize } from '../controllers/useElementSize';
import { exportBoardToPDF } from '../services/exportService';
import { FloatingToolbar } from './FloatingToolbar';
import { PitchTypeSegmentedSwitch } from './PitchTypeSegmentedSwitch';
import { TacticalCanvas } from './TacticalCanvas';
import { TokenEditorModal } from './TokenEditorModal';
import { normalizePitchType } from '../utils/pitchGeometry';

interface QuickMatchBoardModalProps {
  isOpen: boolean;
  onClose: () => void;
  matchTitle?: string;
}

export const QuickMatchBoardModal: React.FC<QuickMatchBoardModalProps> = ({
  isOpen,
  onClose,
  matchTitle,
}) => {
  const manager = useBoardManager({ isolated: true, initialFreehand: true });
  const pitchType = normalizePitchType(manager.boardState.pitchType);
  const containerRef = useRef<HTMLDivElement>(null);
  const pitchSize = usePitchAspectRatioSize(containerRef, 0.996, true, pitchType);
  const [editingTokenId, setEditingTokenId] = useState<string | null>(null);
  const [isPdfLoading, setIsPdfLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !editingTokenId) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, editingTokenId, onClose]);

  const handleExportPdf = useCallback(async () => {
    if (!manager.boardRef.current) return;
    setIsPdfLoading(true);
    try {
      await exportBoardToPDF(manager.boardRef.current, {
        title: matchTitle ? `Pizarra · ${matchTitle}` : 'Pizarra Táctica de Partido',
        tokens: manager.boardState.tokens,
      });
    } finally {
      setIsPdfLoading(false);
    }
  }, [manager.boardRef, manager.boardState.tokens, matchTitle]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[150] bg-[#F8FAFC] text-slate-900 flex flex-col w-screen h-[100dvh] overflow-hidden">
      <header className="h-12 shrink-0 bg-white border-b border-slate-200 px-3 sm:px-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-md bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0">
            <Goal className="w-4 h-4 text-[#059669]" />
          </div>
          <div className="min-w-0">
            <h2 className="text-xs sm:text-sm font-bold text-slate-900 truncate">
              Pizarra Táctica Rápida{matchTitle ? ` · ${matchTitle}` : ''}
            </h2>
            <p className="text-[10.5px] text-slate-500 hidden sm:block">
              Modo mano alzada listo para tablet o banda (el cronómetro sigue activo)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <PitchTypeSegmentedSwitch value={pitchType} onChange={manager.setPitchType} compact />
          <button
            type="button"
            onClick={manager.undoPath}
            disabled={!manager.canUndo}
            className="h-8 px-2.5 rounded-md bg-white border border-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1 disabled:opacity-40 cursor-pointer"
            title="Deshacer (Ctrl+Z)"
          >
            <Undo className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Deshacer</span>
          </button>
          <button
            type="button"
            onClick={manager.redoPath}
            disabled={!manager.canRedo}
            className="h-8 px-2.5 rounded-md bg-white border border-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1 disabled:opacity-40 cursor-pointer"
            title="Rehacer (Ctrl+Y)"
          >
            <Redo className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Rehacer</span>
          </button>
          <button
            type="button"
            onClick={manager.clearBoard}
            className="h-8 px-2.5 rounded-md bg-white border border-slate-200 text-slate-700 hover:bg-red-50 hover:text-red-600 text-xs font-semibold flex items-center gap-1 cursor-pointer"
            title="Limpiar pizarra"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Limpiar</span>
          </button>
          <button
            type="button"
            onClick={() => void handleExportPdf()}
            disabled={isPdfLoading}
            className="h-8 px-2.5 rounded-md bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-50"
          >
            {isPdfLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileDown className="w-3.5 h-3.5" />}
            <span>PDF</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="h-8 px-3 rounded-md bg-[#059669] hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span>Volver al Partido</span>
          </button>
        </div>
      </header>

      <TacticalCanvas
        manager={manager}
        pitchSize={pitchSize}
        containerRef={containerRef}
        onEditToken={setEditingTokenId}
        isFullscreen
      />

      <FloatingToolbar
        manager={manager}
        onEditSelection={setEditingTokenId}
        savedScenes={manager.savedScenes}
        saveScene={manager.saveScene}
        loadScene={manager.loadScene}
        deleteScene={manager.deleteScene}
        playAnimation={manager.playAnimation}
        isPlaying={manager.isPlaying}
      />

      {editingTokenId && manager.boardState.tokens.find(t => t.id === editingTokenId) && (
        <TokenEditorModal
          token={manager.boardState.tokens.find(t => t.id === editingTokenId)!}
          onClose={() => setEditingTokenId(null)}
          onUpdate={manager.updateToken}
          onUpdateTeamColor={manager.updateTeamColor}
          onDelete={id => {
            manager.deleteSelectedToken(id);
            setEditingTokenId(null);
          }}
        />
      )}
    </div>
  );
};
