import React, { useState, useRef, useCallback, useEffect } from 'react';
import { RotateCw, X } from 'lucide-react';
import { useBoardManager } from '../controllers/useBoardManager';
import { usePitchAspectRatioSize } from '../controllers/useElementSize';
import { useBoardOrientation } from '../hooks/useBoardOrientation';
import { TokenEditorModal } from './TokenEditorModal';
import { TacticalCanvas } from './TacticalCanvas';
import { FloatingToolbar } from './FloatingToolbar';
import { ExerciseNotesDrawer } from './ExerciseNotesDrawer';
import { TacticalBoardHeader } from './TacticalBoardHeader';
import { SaveExerciseModal } from './SaveExerciseModal';
import { ClearBoardConfirmModal } from './ClearBoardConfirmModal';
import { useSession } from '../../../context/SessionContext';
import { useTeam } from '../../../context/TeamContext';
import { useClubMembership } from '../../club/hooks/useClubMembership';
import { exportBoardToPDF } from '../services/exportService';
import { renderTacticalThumbnail } from '../../../services/tacticalThumbnail';

const DEFAULT_CATEGORIES = ['Calentamiento', 'Posesión', 'Transiciones', 'Trabajo por Líneas', 'Salida de Balón', 'ABP', 'Otros'];

interface TacticalBoardProps {
  onExit?: () => void;
  defaultVisibility?: 'private' | 'club';
}

export function TacticalBoard({ onExit, defaultVisibility = 'private' }: TacticalBoardProps = {}) {
  const manager = useBoardManager({ defaultVisibility });
  const { boardState, pitchType, setPitchType, isPlaying, savedScenes, saveScene, loadScene, clearBoard, exerciseMeta, setExerciseMeta } = manager;
  const { saveExercise } = useSession();
  const { activeTeam, customCategories } = useTeam();
  const { membership } = useClubMembership();
  const { isMobileOrTablet, isCompactViewport, isPortrait, requestLandscapeFullscreen } = useBoardOrientation();

  const categories = customCategories && customCategories.length > 0 ? customCategories : DEFAULT_CATEGORIES;
  const [isNotesOpen, setIsNotesOpen] = useState(false);
  const [isClearing, setIsClearing] = useState(false);
  const [editingTokenId, setEditingTokenId] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [isPdfLoading, setIsPdfLoading] = useState(false);
  const [videoExportProgress, setVideoExportProgress] = useState<number | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [portraitTipDismissed, setPortraitTipDismissed] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const pitchSize = usePitchAspectRatioSize(containerRef, 0.996, isFullscreen, pitchType);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  useEffect(() => {
    if (!isFullscreen) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isExporting && !isClearing && !editingTokenId && !isNotesOpen) {
        if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
        else setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [isFullscreen, isExporting, isClearing, editingTokenId, isNotesOpen]);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        await requestLandscapeFullscreen();
        setIsFullscreen(Boolean(document.fullscreenElement));
      } else if (document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
        setIsFullscreen(false);
      } else setIsFullscreen(prev => !prev);
    } catch { setIsFullscreen(prev => !prev); }
  }, [requestLandscapeFullscreen]);

  const handleExitStudio = useCallback(() => {
    if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
    onExit?.();
  }, [onExit]);

  const confirmSaveToLibrary = async (mode: 'overwrite' | 'copy' = 'overwrite') => {
    if (!exerciseMeta.title.trim() || exerciseMeta.duration < 1) return;
    setIsSaving(true);
    try {
      const isCopy = mode === 'copy' || !exerciseMeta.id;
      const newId = isCopy ? crypto.randomUUID() : exerciseMeta.id!;
      const newCreatedAt = isCopy ? Date.now() : (exerciseMeta.createdAt || Date.now());
      const vis = exerciseMeta.visibility === 'club' && membership.club ? 'club' : 'private';
      const normalizedBoard = { ...boardState, pitchType };
      const generatedThumbnail = renderTacticalThumbnail(savedScenes[0]?.state || normalizedBoard);

      await saveExercise({
        id: newId, title: exerciseMeta.title.trim(), category: exerciseMeta.category, modality: exerciseMeta.modality,
        pitchType, duration: exerciseMeta.duration, notes: exerciseMeta.notes, createdAt: newCreatedAt,
        thumbnailUrl: generatedThumbnail, isCommunityOfficial: false, visibility: vis,
        clubId: vis === 'club' && membership.club ? membership.club.id : null,
        authorName: vis === 'club' ? (activeTeam?.name || 'Cuerpo Técnico') : undefined,
        boardState: normalizedBoard, scenes: savedScenes,
      });
      setExerciseMeta(prev => ({ ...prev, id: newId, createdAt: newCreatedAt }));
      alert(isCopy && exerciseMeta.id ? '¡Copia guardada como nuevo ejercicio en la biblioteca!' : '¡Ejercicio guardado en la biblioteca con éxito!');
      setIsExporting(false);
    } catch (error) {
      console.error('Error al guardar el ejercicio:', error);
      alert('Hubo un error al guardar el ejercicio.');
    } finally { setIsSaving(false); }
  };

  const handleExportPDF = useCallback(async () => {
    if (!manager.boardRef.current) return;
    setIsPdfLoading(true);
    try {
      await exportBoardToPDF(manager.boardRef.current, {
        title: exerciseMeta.title || 'Pizarra Táctica', category: exerciseMeta.category, duration: exerciseMeta.duration,
        modality: exerciseMeta.modality, notes: exerciseMeta.notes, tokens: boardState.tokens,
      });
    } finally { setIsPdfLoading(false); }
  }, [manager.boardRef, exerciseMeta, boardState.tokens]);

  const handleExportVideo = useCallback(async () => {
    if (savedScenes.length < 2) {
      alert('Se necesitan al menos 2 fotogramas en la línea de tiempo para exportar un vídeo.');
      return;
    }
    setVideoExportProgress(0);
    try {
      const { exportTacticalVideo } = await import('../../../services/tacticalVideoExport');
      await exportTacticalVideo(
        { title: exerciseMeta.title || 'Pizarra Táctica', category: exerciseMeta.category || 'Táctica', modality: exerciseMeta.modality || 'F11', boardState, scenes: savedScenes },
        pct => setVideoExportProgress(pct / 100)
      );
    } catch (err: any) {
      alert(err.message || 'Error al exportar el vídeo táctico.');
    } finally { setVideoExportProgress(null); }
  }, [savedScenes, exerciseMeta, boardState]);

  const hasNotes = Boolean(exerciseMeta.notes && exerciseMeta.notes.trim().length > 0);

  return (
    <div className="flex flex-col h-full w-full bg-[#F8FAFC] text-slate-900 relative overflow-hidden">
      <TacticalBoardHeader
        title={exerciseMeta.title} pitchType={pitchType} canUndo={manager.canUndo} canRedo={manager.canRedo}
        hasNotes={hasNotes} isNotesOpen={isNotesOpen} isPdfLoading={isPdfLoading} isFullscreen={isFullscreen}
        canExportVideo={savedScenes.length >= 2} videoExportProgress={videoExportProgress}
        onExit={onExit ? handleExitStudio : undefined}
        onChangeTitle={title => setExerciseMeta(prev => ({ ...prev, title }))} onChangePitchType={setPitchType}
        onUndo={manager.undoPath} onRedo={manager.redoPath} onRequestClear={() => setIsClearing(true)}
        onToggleNotes={() => setIsNotesOpen(prev => !prev)} onExportPdf={() => void handleExportPDF()}
        onExportVideo={() => void handleExportVideo()} onRequestSave={() => setIsExporting(true)}
        onToggleFullscreen={() => void toggleFullscreen()}
      />

      {isMobileOrTablet && isPortrait && !portraitTipDismissed && (
        <div className="absolute top-12 left-1/2 -translate-x-1/2 z-40 max-w-[94vw] bg-white/95 backdrop-blur-sm border border-emerald-300 rounded-full px-3 py-1.5 shadow-md flex items-center gap-2 text-[11.5px]">
          <RotateCw className="w-3.5 h-3.5 text-[#059669] shrink-0" />
          <span className="text-slate-700 font-medium truncate">Gira tu dispositivo a horizontal para ver la pizarra completa</span>
          <button type="button" onClick={() => void requestLandscapeFullscreen()} className="px-2 py-0.5 rounded-full bg-[#059669] text-white text-[11px] font-semibold shrink-0 cursor-pointer">
            Horizontal
          </button>
          <button type="button" onClick={() => setPortraitTipDismissed(true)} className="text-slate-400 hover:text-slate-700 p-0.5 cursor-pointer shrink-0" aria-label="Cerrar aviso">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <TacticalCanvas manager={manager} pitchSize={pitchSize} containerRef={containerRef} onEditToken={setEditingTokenId} isFullscreen={isFullscreen} />
      <FloatingToolbar manager={manager} onEditSelection={setEditingTokenId} savedScenes={savedScenes} saveScene={saveScene} loadScene={loadScene} deleteScene={manager.deleteScene} playAnimation={manager.playAnimation} isPlaying={isPlaying} onExportVideo={handleExportVideo} videoExportProgress={videoExportProgress} isCompactViewport={isCompactViewport} />
      <ExerciseNotesDrawer isOpen={isNotesOpen} onClose={() => setIsNotesOpen(false)} meta={exerciseMeta} onChangeMeta={setExerciseMeta} categories={categories} onExportPDF={handleExportPDF} isPdfLoading={isPdfLoading} onSaveToLibrary={confirmSaveToLibrary} isSaving={isSaving} />
      <SaveExerciseModal isOpen={isExporting} meta={exerciseMeta} categories={categories} hasClub={Boolean(membership.club)} clubName={membership.club?.name} isSaving={isSaving} onChangeMeta={setExerciseMeta} onConfirm={confirmSaveToLibrary} onClose={() => setIsExporting(false)} />
      <ClearBoardConfirmModal isOpen={isClearing} onCancel={() => setIsClearing(false)} onConfirm={() => { clearBoard(); setIsClearing(false); }} />

      {editingTokenId && boardState.tokens.find(t => t.id === editingTokenId) && (
        <TokenEditorModal token={boardState.tokens.find(t => t.id === editingTokenId)!} onClose={() => setEditingTokenId(null)} onUpdate={manager.updateToken} onUpdateTeamColor={manager.updateTeamColor} onDelete={id => { manager.deleteSelectedToken(id); setEditingTokenId(null); }} />
      )}
    </div>
  );
}
