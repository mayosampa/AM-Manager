import React, { useState } from 'react';
import { Box, ChevronUp, Film, Loader2, Pause, Play, Plus, Users, Video, X } from 'lucide-react';
import { useTeam } from '../../../context/TeamContext';
import { useBoardManager } from '../controllers/useBoardManager';
import { SavedScene } from '../../../types';
import { FloatingTimeline } from './FloatingTimeline';
import { ToolbarDrawingControls } from './ToolbarDrawingControls';
import { ToolbarMaterialDrawer } from './ToolbarMaterialDrawer';
import { ToolbarSquadDrawer } from './ToolbarSquadDrawer';

interface Props {
  manager: ReturnType<typeof useBoardManager>;
  onEditSelection: (id: string) => void;
  savedScenes: SavedScene[];
  saveScene: (title: string) => void;
  loadScene: (sceneOrId: SavedScene | string) => void;
  deleteScene?: (id: string) => void;
  playAnimation?: () => void;
  isPlaying?: boolean;
  onExportVideo?: () => Promise<void>;
  videoExportProgress?: number | null;
  isCompactViewport?: boolean;
}

export function FloatingToolbar({
  manager, savedScenes, saveScene, loadScene, deleteScene, playAnimation, isPlaying,
  onExportVideo, videoExportProgress, isCompactViewport = false,
}: Props) {
  const { activeTeam } = useTeam();
  const { boardState, addPlayer, addToken, addFormation, setLaneOverlay } = manager;
  const [activeDrawer, setActiveDrawer] = useState<'material' | 'squad' | 'timeline' | null>(null);

  const rosterPlayers = activeTeam?.players || [];
  const isRecording = videoExportProgress !== null && videoExportProgress !== undefined;
  const canAnimate = savedScenes.length >= 2;
  const toggleDrawer = (drawer: 'material' | 'squad' | 'timeline') => setActiveDrawer(prev => (prev === drawer ? null : drawer));

  const drawerWidthCls = activeDrawer === 'timeline'
    ? 'w-[92vw] sm:w-[700px] lg:w-[860px]'
    : 'w-64 max-w-[78vw] sm:w-[680px] lg:w-[860px] lg:max-w-[92vw]';

  return (
    <>
      {activeDrawer !== null && (
        <div className={`absolute bottom-12 sm:bottom-14 left-2 sm:left-1/2 sm:-translate-x-1/2 ${drawerWidthCls} z-40 bg-white/95 backdrop-blur-md border border-slate-200 rounded-xl shadow-lg max-h-[calc(100dvh-56px)] flex flex-col overflow-hidden`}>
          <div className="h-8 sm:h-9 px-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-800 uppercase tracking-wider truncate">
              {activeDrawer === 'material' && <><Box className="w-3.5 h-3.5 text-[#059669]" /> <span>Material y Zonas</span></>}
              {activeDrawer === 'squad' && <><Users className="w-3.5 h-3.5 text-[#059669]" /> <span>Plantilla y Formaciones</span></>}
              {activeDrawer === 'timeline' && <><Film className="w-3.5 h-3.5 text-[#059669]" /> <span>Fotogramas ({savedScenes.length})</span></>}
            </div>
            <button type="button" onClick={() => setActiveDrawer(null)} className="w-6 h-6 rounded-md text-slate-400 hover:text-slate-800 flex items-center justify-center cursor-pointer" title="Cerrar bandeja">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 min-h-0 max-h-[calc(100dvh-104px)] overflow-y-auto [&::-webkit-scrollbar]:hidden">
            {activeDrawer === 'material' && (
              <ToolbarMaterialDrawer laneOverlay={boardState.laneOverlay} onAddToken={addToken} onCloseDrawer={() => setActiveDrawer(null)} onSetLaneOverlay={setLaneOverlay} />
            )}
            {activeDrawer === 'squad' && (
              <ToolbarSquadDrawer players={rosterPlayers} onAddPlayer={addPlayer} onAddFormation={addFormation} />
            )}
            {activeDrawer === 'timeline' && (
              <FloatingTimeline savedScenes={savedScenes} saveScene={saveScene} loadScene={loadScene} deleteScene={deleteScene} playAnimation={playAnimation} isPlaying={isPlaying} onExportVideo={onExportVideo} videoExportProgress={videoExportProgress} />
            )}
          </div>
        </div>
      )}

      <footer className="h-12 sm:h-14 max-h-[calc(100dvh-56px)] shrink-0 bg-white border-t border-slate-200 px-2 sm:px-3 flex items-center justify-between gap-2 z-30 overflow-x-auto overflow-y-auto [&::-webkit-scrollbar]:hidden">
        <ToolbarDrawingControls manager={manager} />

        <div className="flex items-center gap-1.5 shrink-0">
          <button type="button" onClick={() => toggleDrawer('material')} className={`h-8 sm:h-9 px-2.5 rounded-md border text-xs font-bold flex items-center gap-1 shrink-0 cursor-pointer ${activeDrawer === 'material' ? 'bg-emerald-50 border-emerald-400 text-emerald-800' : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'}`}>
            <Box className="w-3.5 h-3.5 text-[#059669]" />
            <span>Material</span>
            <ChevronUp className={`w-3.5 h-3.5 transition-transform ${activeDrawer === 'material' ? 'rotate-180 text-[#059669]' : 'text-slate-400'}`} />
          </button>

          <button type="button" onClick={() => toggleDrawer('squad')} className={`h-8 sm:h-9 px-2.5 rounded-md border text-xs font-bold flex items-center gap-1 shrink-0 cursor-pointer ${activeDrawer === 'squad' ? 'bg-emerald-50 border-emerald-400 text-emerald-800' : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'}`}>
            <Users className="w-3.5 h-3.5 text-[#059669]" />
            <span>Plantilla</span>
            <ChevronUp className={`w-3.5 h-3.5 transition-transform ${activeDrawer === 'squad' ? 'rotate-180 text-[#059669]' : 'text-slate-400'}`} />
          </button>

          <button type="button" onClick={() => toggleDrawer('timeline')} className={`h-8 sm:h-9 px-2.5 rounded-full lg:rounded-md border text-xs font-bold flex items-center gap-1 shrink-0 cursor-pointer ${activeDrawer === 'timeline' ? 'bg-emerald-50 border-emerald-400 text-emerald-800' : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'}`}>
            <Film className="w-3.5 h-3.5 text-[#059669]" />
            <span>{isCompactViewport ? `Fotogramas (${savedScenes.length})` : `Animación (${savedScenes.length})`}</span>
            <ChevronUp className={`w-3.5 h-3.5 transition-transform ${activeDrawer === 'timeline' ? 'rotate-180 text-[#059669]' : 'text-slate-400'}`} />
          </button>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {playAnimation && (
            <button type="button" onClick={playAnimation} disabled={isPlaying || !canAnimate} className={`h-8 sm:h-9 w-8 sm:w-9 rounded-md border flex items-center justify-center shrink-0 ${canAnimate && !isPlaying ? 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100 cursor-pointer' : 'bg-slate-50 border-slate-200 text-slate-400 cursor-not-allowed'}`} title={canAnimate ? 'Reproducir animación' : 'Necesitas al menos 2 fotogramas'}>
              {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
            </button>
          )}
          <button type="button" onClick={() => saveScene(`Fotograma ${savedScenes.length + 1}`)} className="h-8 sm:h-9 px-2 sm:px-2.5 rounded-md bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 text-xs font-semibold flex items-center gap-1 cursor-pointer shrink-0" title="Capturar estado actual">
            <Plus className="w-3.5 h-3.5" /> <span>Fotograma</span>
          </button>
          {onExportVideo && (
            <button type="button" onClick={onExportVideo} disabled={isRecording || !canAnimate} className={`hidden md:flex h-8 sm:h-9 px-2.5 rounded-md border text-xs font-semibold items-center gap-1.5 shrink-0 ${isRecording || !canAnimate ? 'bg-slate-50 border-slate-200 text-slate-400 cursor-not-allowed' : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-800 cursor-pointer'}`}>
              {isRecording ? <><Loader2 className="w-3.5 h-3.5 animate-spin text-[#059669]" /> <span className="font-mono text-emerald-700">{Math.round((videoExportProgress ?? 0) * 100)}%</span></> : <><Video className="w-3.5 h-3.5 text-[#059669]" /> <span>MP4</span></>}
            </button>
          )}
        </div>
      </footer>
    </>
  );
}
