import React, { useState, useRef, useCallback, useEffect } from 'react';
import { BoardState, BoardToken, Point, ToolMode, DrawingPath, GeometricShape, SavedScene, TeamType, ArrowMode, PitchType } from '../../../types';
import { useSession } from '../../../context/SessionContext';
import { useTeam } from '../../../context/TeamContext';
import { cacheService } from '../../../services/cacheService';
import { fitStroke, strokeToPoints, buildPathGeometry, findPathAt, resolveStroke, getPathMidpointPx, simplifyFreehandPoints, buildFreehandSvgPath, Stroke } from '../utils/arrowGeometry';
import { FORMATIONS, toOwnHalf, findFreeSlot } from '../constants/formations';
import { normalizePitchType } from '../utils/pitchGeometry';

/** Minimum pointer travel (in % of pitch) before a new freehand point is recorded. */
const DRAW_DECIMATION_PCT = 0.35;

const uid = () => Math.random().toString(36).substring(2, 9);

/**
 * Board controller.
 *
 * Performance contract: during an active gesture (drag / rotate / scale / freehand draw)
 * NOTHING goes through React state. Pointer data is written into refs and painted
 * imperatively once per animation frame (rAF). React state is committed ONCE on pointerup.
 */
export interface UseBoardManagerOptions {
  isolated?: boolean;
  initialFreehand?: boolean;
  defaultVisibility?: 'private' | 'club';
}

export function useBoardManager(options: UseBoardManagerOptions = {}) {
  const { isolated = false, initialFreehand = false, defaultVisibility = 'private' } = options;
  const { loadedExercise, clearLoadedExercise } = useSession();
  const { activeTeam } = useTeam();
  const isF7 = activeTeam?.modality === 'F7';
  const boardRef = useRef<HTMLDivElement>(null);

  // The board ALWAYS starts empty: teams are invoked on demand.
  const [boardState, setBoardState] = useState<BoardState>(() => ({
    tokens: [],
    paths: [],
    shapes: [],
    selectedTokenId: null,
    selectedShapeId: null,
    selectedPathId: null,
    currentTool: initialFreehand ? 'draw' : 'pointer',
    currentPathType: initialFreehand ? 'freehand' : 'pass',
    drawingColor: initialFreehand ? '#eab308' : '#ffffff',
    strokeWidth: 3.5,
    laneOverlay: 'none',
    arrowMode: 'straight',
    pitchType: 'full',
  }));

  const [savedScenes, setSavedScenes] = useState<SavedScene[]>(() => {
    if (isolated) return [];
    const initialScenes = loadedExercise?.scenes || (loadedExercise as any)?.frames;
    if (initialScenes) {
      return initialScenes
        .filter((s: any) => s && (s.state || s.boardState))
        .map((s: any, i: number) => {
          const st = s.state || s.boardState;
          return {
            ...s,
            title: s.title || `Fotograma ${i + 1}`,
            state: { ...st, pitchType: normalizePitchType(st?.pitchType ?? loadedExercise?.pitchType ?? loadedExercise?.modality) },
          };
        });
    }
    const parsed = cacheService.get<any[]>('am_manager_scenes', []);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((s: any) => s && (s.state || s.boardState))
      .map((s: any, i: number) => {
        const st = s.state || s.boardState;
        return {
          ...s,
          title: s.title || `Fotograma ${i + 1}`,
          state: { ...st, pitchType: normalizePitchType(st?.pitchType) },
        };
      });
  });

  useEffect(() => {
    if (!isolated) {
      cacheService.set('am_manager_scenes', savedScenes);
    }
  }, [savedScenes, isolated]);

  const [exerciseMeta, setExerciseMeta] = useState<{
    id?: string;
    createdAt?: number;
    title: string;
    category: string;
    duration: number;
    modality: 'F7' | 'F11' | 'Universal';
    notes: string;
    visibility?: 'private' | 'club';
  }>(() => ({
    id: loadedExercise?.isCommunityOfficial ? undefined : loadedExercise?.id,
    createdAt: loadedExercise?.isCommunityOfficial ? undefined : loadedExercise?.createdAt,
    title: loadedExercise?.title || '',
    category: loadedExercise?.category || (loadedExercise as any)?.state?.laneOverlay || 'Posesión',
    duration: loadedExercise?.duration || loadedExercise?.durationMin || 15,
    modality:
      (loadedExercise?.modality as 'F7' | 'F11' | 'Universal') ||
      (loadedExercise?.format === 'F7' ? 'F7' : loadedExercise?.format === 'F11' ? 'F11' : 'Universal'),
    notes: loadedExercise?.notes || loadedExercise?.description || '',
    visibility: loadedExercise ? (loadedExercise.visibility === 'club' ? 'club' : 'private') : defaultVisibility,
  }));

  // Al cambiar entre modo Entrenador/Coordinación en un lienzo nuevo, sincroniza la visibilidad por defecto.
  useEffect(() => {
    if (!isolated && !loadedExercise) {
      setExerciseMeta(prev => (prev.id ? prev : { ...prev, visibility: defaultVisibility }));
    }
  }, [defaultVisibility, isolated, loadedExercise]);

  // Sync when loading an exercise from Library
  useEffect(() => {
    if (isolated) return;
    if (loadedExercise) {
      const incomingScenes = loadedExercise.scenes || (loadedExercise as any).frames || [];
      const initialBoard = loadedExercise.boardState || incomingScenes[0]?.state;
      const resolvedPitchType = normalizePitchType(
        initialBoard?.pitchType ?? loadedExercise.pitchType ?? loadedExercise.modality
      );
      if (initialBoard) {
        setBoardState({ strokeWidth: 3.5, ...initialBoard, pitchType: resolvedPitchType });
      } else {
        setBoardState(prev => ({ ...prev, pitchType: resolvedPitchType }));
      }
      if (incomingScenes.length > 0) {
        setSavedScenes(
          incomingScenes
            .filter((s: any) => s && (s.state || s.boardState))
            .map((s: any, i: number) => {
              const st = s.state || s.boardState;
              return {
                ...s,
                title: s.title || `Fotograma ${i + 1}`,
                state: { ...st, pitchType: normalizePitchType(st?.pitchType ?? resolvedPitchType) },
              };
            })
        );
      }
      setExerciseMeta({
        id: loadedExercise.isCommunityOfficial ? undefined : loadedExercise.id,
        createdAt: loadedExercise.isCommunityOfficial ? undefined : loadedExercise.createdAt,
        title: loadedExercise.title || '',
        category: loadedExercise.category || (loadedExercise as any)?.state?.laneOverlay || 'Posesión',
        duration: loadedExercise.duration || loadedExercise.durationMin || 15,
        modality:
          (loadedExercise.modality as 'F7' | 'F11' | 'Universal') ||
          (loadedExercise.format === 'F7' ? 'F7' : loadedExercise.format === 'F11' ? 'F11' : 'Universal'),
        notes: loadedExercise.notes || loadedExercise.description || '',
        visibility: loadedExercise.visibility === 'club' ? 'club' : 'private',
      });
      clearLoadedExercise(); // Consume it once loaded
    }
  }, [loadedExercise, clearLoadedExercise, isolated]);

  useEffect(() => {
    // Reset to an EMPTY pitch when modality changes (unless an exercise is being loaded)
    if (!isolated && !loadedExercise) {
      setBoardState(prev => ({ ...prev, tokens: [], paths: [], shapes: [], selectedTokenId: null, selectedShapeId: null }));
    }
  }, [activeTeam?.modality, isolated]);

  const [isPlaying, setIsPlaying] = useState(false);

  // ── Gesture refs (never trigger renders) ──
  const rotatingTokenId = useRef<string | null>(null);
  const draggingTokenId = useRef<string | null>(null);
  const scalingTokenId  = useRef<string | null>(null);
  const dragTargetPos   = useRef<Point | null>(null);
  const dragTargetRot   = useRef<number | null>(null);
  const dragTargetScale = useRef<number | null>(null);
  const rafId           = useRef<number | null>(null);
  const boardRectRef    = useRef<DOMRect | null>(null);

  // Freehand drawing (imperative live preview)
  const isDrawingRef    = useRef(false);
  const draftPointsRef  = useRef<Point[]>([]);
  const livePathRef     = useRef<SVGPathElement>(null);
  const liveHeadRef     = useRef<SVGPolygonElement>(null);
  const drawRafRef      = useRef<number | null>(null);

  // Latest-value mirrors so the hot handlers can stay referentially stable
  const tokensRef    = useRef(boardState.tokens);
  const pathsRef     = useRef(boardState.paths);
  const shapesRef    = useRef(boardState.shapes);
  const toolRef        = useRef(boardState.currentTool);
  const pathTypeRef    = useRef(boardState.currentPathType);
  const arrowModeRef   = useRef<ArrowMode>(boardState.arrowMode || 'straight');
  const strokeWidthRef = useRef<number>(boardState.strokeWidth || 3.5);
  tokensRef.current      = boardState.tokens;
  pathsRef.current       = boardState.paths;
  shapesRef.current      = boardState.shapes;
  toolRef.current        = boardState.currentTool;
  pathTypeRef.current    = boardState.currentPathType;
  arrowModeRef.current   = boardState.arrowMode || 'straight';
  strokeWidthRef.current = boardState.strokeWidth || 3.5;

  // Lightweight undo/redo history stacks (store up to 40 snapshots of tokens, paths, shapes)
  type BoardSnapshot = { tokens: BoardToken[]; paths: DrawingPath[]; shapes: GeometricShape[] };
  const cloneSnapshot = (toks: BoardToken[], pths: DrawingPath[], shps: GeometricShape[]): BoardSnapshot => ({
    tokens: (toks || []).map(t => ({ ...t, position: { ...t.position } })),
    paths: (pths || []).map(p => ({ ...p, points: (p.points || []).map(pt => ({ ...pt })) })),
    shapes: (shps || []).map(s => ({ ...s, points: (s.points || []).map(pt => ({ ...pt })) })),
  });
  const historyRef = useRef<BoardSnapshot[]>([]);
  const redoRef    = useRef<BoardSnapshot[]>([]);
  const [historyCounts, setHistoryCounts] = useState({ undo: 0, redo: 0 });

  const pushHistorySnapshot = useCallback(() => {
    const snap = cloneSnapshot(tokensRef.current, pathsRef.current, shapesRef.current);
    historyRef.current = [...historyRef.current.slice(-39), snap];
    redoRef.current = [];
    setHistoryCounts({ undo: historyRef.current.length, redo: 0 });
  }, []);

  // Drag offset from token center so large tactical notes never jump when grabbed by their header or corner
  const dragOffsetRef = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });

  // Imperative arrow / path editing (move whole path or drag start / end / control handles)
  const editingPathRef = useRef<{
    id: string;
    mode: 'start' | 'end' | 'control' | 'body';
    initialStroke: Stroke;
    initialPoints?: Point[];
    currentPoints?: Point[];
    startPointer: Point;
    currentStroke: Stroke;
    type: DrawingPath['type'];
  } | null>(null);
  const pathEditRafRef = useRef<number | null>(null);

  /** Reads the board rect ONCE per gesture (avoids a forced reflow on every pointermove). */
  const captureBoardRect = useCallback(() => {
    boardRectRef.current = boardRef.current ? boardRef.current.getBoundingClientRect() : null;
    return boardRectRef.current;
  }, []);

  const getRelativePosition = useCallback((clientX: number, clientY: number): Point => {
    const rect = boardRectRef.current || captureBoardRect();
    if (!rect || rect.width === 0 || rect.height === 0) return { x: 0, y: 0 };
    const x = ((clientX - rect.left) / rect.width) * 100;
    const y = ((clientY - rect.top) / rect.height) * 100;
    return { x: Math.max(0, Math.min(100, x)), y: Math.max(0, Math.min(100, y)) };
  }, [captureBoardRect]);

  const selectToken = (id: string) =>
    setBoardState(prev => (
      prev.selectedTokenId === id && !prev.selectedShapeId && !prev.selectedPathId && prev.currentTool === 'pointer'
        ? prev
        : { ...prev, selectedTokenId: id, selectedShapeId: null, selectedPathId: null, currentTool: 'pointer' }
    ));

  const selectPath = useCallback((id: string | null) => {
    setBoardState(prev => (prev.selectedPathId === id ? prev : { ...prev, selectedPathId: id, selectedTokenId: null, selectedShapeId: null }));
  }, []);

  const setMenuVisible = (visible: boolean) => {
    const menu = document.getElementById('contextual-token-menu');
    if (menu) {
      menu.style.opacity = visible ? '1' : '0';
      menu.style.pointerEvents = visible ? 'auto' : 'none';
    }
  };

  // ── Imperative painters (run inside rAF) ──
  const updateDOM = useCallback(() => {
    rafId.current = null;
    if (draggingTokenId.current && dragTargetPos.current) {
      const el = document.getElementById(`token-${draggingTokenId.current}`);
      if (el) {
        el.style.left = `${dragTargetPos.current.x}%`;
        el.style.top  = `${dragTargetPos.current.y}%`;
      }
    }
    if (rotatingTokenId.current && dragTargetRot.current !== null) {
      const el = document.getElementById(`token-${rotatingTokenId.current}`);
      if (el) {
        const s = parseFloat(el.dataset.scale || '1');
        el.dataset.rotation = String(dragTargetRot.current);
        el.style.transform = `rotate(${dragTargetRot.current}deg) scale(${s})`;
      }
    }
    if (scalingTokenId.current && dragTargetScale.current !== null) {
      const el = document.getElementById(`token-${scalingTokenId.current}`);
      if (el) {
        const r = parseFloat(el.dataset.rotation || '0');
        el.dataset.scale = String(dragTargetScale.current);
        el.style.transform = `rotate(${r}deg) scale(${dragTargetScale.current})`;
        el.style.setProperty('--ts', String(dragTargetScale.current));
      }
    }
  }, []);

  const scheduleDOM = useCallback(() => {
    if (!rafId.current) rafId.current = requestAnimationFrame(updateDOM);
  }, [updateDOM]);

  const handleTokenPointerDown = useCallback((e: React.PointerEvent, id: string) => {
    e.stopPropagation();

    // Mode Eraser (Goma): 1-tap deletion with Undo snapshot
    if (toolRef.current === 'eraser') {
      pushHistorySnapshot();
      setBoardState(prev => ({
        ...prev,
        tokens: prev.tokens.filter(t => t.id !== id),
        selectedTokenId: prev.selectedTokenId === id ? null : prev.selectedTokenId,
      }));
      return;
    }

    // Grabbing any token or tactical note automatically activates pointer mode and starts window-tracked drag
    toolRef.current = 'pointer';
    captureBoardRect();
    const token = tokensRef.current.find(t => t.id === id);
    const startPointer = getRelativePosition(e.clientX, e.clientY);
    if (token) {
      dragOffsetRef.current = {
        dx: token.position.x - startPointer.x,
        dy: token.position.y - startPointer.y,
      };
    } else {
      dragOffsetRef.current = { dx: 0, dy: 0 };
    }

    draggingTokenId.current = id;
    dragTargetPos.current = null;
    selectToken(id);
    setMenuVisible(false);

    const onWindowMove = (ev: PointerEvent) => {
      if (draggingTokenId.current !== id) return;
      const raw = getRelativePosition(ev.clientX, ev.clientY);
      const nextX = Math.max(0, Math.min(100, raw.x + dragOffsetRef.current.dx));
      const nextY = Math.max(0, Math.min(100, raw.y + dragOffsetRef.current.dy));
      dragTargetPos.current = { x: nextX, y: nextY };
      scheduleDOM();
    };

    const onWindowUp = () => {
      window.removeEventListener('pointermove', onWindowMove);
      window.removeEventListener('pointerup', onWindowUp);
      window.removeEventListener('pointercancel', onWindowUp);
      if (rafId.current) {
        cancelAnimationFrame(rafId.current);
        rafId.current = null;
      }
      setMenuVisible(true);
      if (draggingTokenId.current === id) {
        const pos = dragTargetPos.current;
        draggingTokenId.current = null;
        dragTargetPos.current = null;
        if (pos) {
          pushHistorySnapshot();
          setBoardState(prev => ({
            ...prev,
            tokens: prev.tokens.map(t => (t.id === id ? { ...t, position: pos } : t)),
          }));
        }
      }
      boardRectRef.current = null;
    };

    window.addEventListener('pointermove', onWindowMove);
    window.addEventListener('pointerup', onWindowUp);
    window.addEventListener('pointercancel', onWindowUp);
  }, [captureBoardRect, getRelativePosition, pushHistorySnapshot, scheduleDOM]);

  const handleRotateStart = useCallback((e: React.PointerEvent, id: string) => {
    e.stopPropagation();
    e.preventDefault();
    captureBoardRect();
    rotatingTokenId.current = id;
    dragTargetRot.current = null;
    selectToken(id);
    setMenuVisible(false);

    const onWindowMove = (ev: PointerEvent) => {
      if (rotatingTokenId.current !== id) return;
      const token = tokensRef.current.find(t => t.id === id);
      if (!token) return;
      const pos = getRelativePosition(ev.clientX, ev.clientY);
      const rect = boardRectRef.current;
      const dx = (pos.x - token.position.x) * (rect ? rect.width : 1);
      const dy = (pos.y - token.position.y) * (rect ? rect.height : 1);
      let angle = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
      if (angle < 0) angle += 360;
      dragTargetRot.current = angle;
      scheduleDOM();
    };

    const onWindowUp = () => {
      window.removeEventListener('pointermove', onWindowMove);
      window.removeEventListener('pointerup', onWindowUp);
      window.removeEventListener('pointercancel', onWindowUp);
      if (rafId.current) {
        cancelAnimationFrame(rafId.current);
        rafId.current = null;
      }
      setMenuVisible(true);
      if (rotatingTokenId.current === id) {
        const rot = dragTargetRot.current;
        rotatingTokenId.current = null;
        dragTargetRot.current = null;
        if (rot !== null) {
          pushHistorySnapshot();
          setBoardState(prev => ({
            ...prev,
            tokens: prev.tokens.map(t => (t.id === id ? { ...t, rotation: rot } : t)),
          }));
        }
      }
      boardRectRef.current = null;
    };

    window.addEventListener('pointermove', onWindowMove);
    window.addEventListener('pointerup', onWindowUp);
    window.addEventListener('pointercancel', onWindowUp);
  }, [captureBoardRect, getRelativePosition, pushHistorySnapshot, scheduleDOM]);

  /** Start scaling a token by dragging its scale handle */
  const handleScaleStart = useCallback((e: React.PointerEvent, id: string) => {
    e.stopPropagation();
    e.preventDefault();
    captureBoardRect();
    scalingTokenId.current = id;
    dragTargetScale.current = null;
    selectToken(id);
    setMenuVisible(false);

    const onWindowMove = (ev: PointerEvent) => {
      if (scalingTokenId.current !== id) return;
      const token = tokensRef.current.find(t => t.id === id);
      const rect = boardRectRef.current;
      if (!token || !rect) return;
      const centerX = rect.left + (token.position.x / 100) * rect.width;
      const centerY = rect.top  + (token.position.y / 100) * rect.height;
      const d = Math.hypot(ev.clientX - centerX, ev.clientY - centerY);
      const MIN_DIST = 20, MAX_DIST = 120, MIN_SCALE = 0.5, MAX_SCALE = 3.0;
      const raw = MIN_SCALE + ((d - MIN_DIST) / (MAX_DIST - MIN_DIST)) * (MAX_SCALE - MIN_SCALE);
      dragTargetScale.current = Math.min(MAX_SCALE, Math.max(MIN_SCALE, raw));
      scheduleDOM();
    };

    const onWindowUp = () => {
      window.removeEventListener('pointermove', onWindowMove);
      window.removeEventListener('pointerup', onWindowUp);
      window.removeEventListener('pointercancel', onWindowUp);
      if (rafId.current) {
        cancelAnimationFrame(rafId.current);
        rafId.current = null;
      }
      setMenuVisible(true);
      if (scalingTokenId.current === id) {
        const scale = dragTargetScale.current;
        scalingTokenId.current = null;
        dragTargetScale.current = null;
        if (scale !== null) {
          pushHistorySnapshot();
          setBoardState(prev => ({
            ...prev,
            tokens: prev.tokens.map(t => (t.id === id ? { ...t, scale } : t)),
          }));
        }
      }
      boardRectRef.current = null;
    };

    window.addEventListener('pointermove', onWindowMove);
    window.addEventListener('pointerup', onWindowUp);
    window.addEventListener('pointercancel', onWindowUp);
  }, [captureBoardRect, pushHistorySnapshot, scheduleDOM]);

  const deletePath = useCallback((id: string) => {
    pushHistorySnapshot();
    setBoardState(prev => ({
      ...prev,
      paths: prev.paths.filter(p => p.id !== id),
      selectedPathId: prev.selectedPathId === id ? null : prev.selectedPathId
    }));
  }, [pushHistorySnapshot]);

  const setArrowMode = useCallback((mode: ArrowMode) => {
    arrowModeRef.current = mode;
    setBoardState(prev => ({ ...prev, arrowMode: mode }));
  }, []);

  const toggleArrowMode = useCallback(() => {
    const next = arrowModeRef.current === 'straight' ? 'curve' : 'straight';
    setArrowMode(next);
  }, [setArrowMode]);

  const paintLivePath = useCallback(() => {
    drawRafRef.current = null;
    const rect = boardRectRef.current;
    const pathEl = livePathRef.current;
    if (!rect || !pathEl) return;
    const pts = draftPointsRef.current;
    if (pts.length === 0) return;

    if (pathTypeRef.current === 'freehand') {
      const d = buildFreehandSvgPath(pts, rect.width, rect.height);
      pathEl.setAttribute('d', d);
      if (liveHeadRef.current) liveHeadRef.current.setAttribute('points', '');
      return;
    }

    if (pts.length < 2) return;
    const isCurve = arrowModeRef.current === 'curve';
    const stroke = fitStroke(pts, isCurve);
    if (!stroke) return;
    const { d, head } = buildPathGeometry(
      { points: strokeToPoints(stroke), type: pathTypeRef.current, curved: Boolean(stroke.control) },
      rect.width,
      rect.height
    );
    pathEl.setAttribute('d', d);
    if (liveHeadRef.current) liveHeadRef.current.setAttribute('points', head || '');
  }, []);

  const paintEditedPath = useCallback(() => {
    pathEditRafRef.current = null;
    const edit = editingPathRef.current;
    const rect = boardRectRef.current;
    if (!edit || !rect || rect.width <= 0 || rect.height <= 0) return;

    const { id, currentStroke, type, currentPoints } = edit;
    const hitEl = document.getElementById(`path-hit-${id}`);
    const glowEl = document.getElementById(`path-glow-${id}`);
    const bodyEl = document.getElementById(`path-body-${id}`) as unknown as SVGPathElement | null;
    const headEl = document.getElementById(`path-head-${id}`);
    const delEl = document.getElementById(`path-del-${id}`);
    const startHandleEl = document.getElementById(`path-handle-start-${id}`);
    const endHandleEl = document.getElementById(`path-handle-end-${id}`);
    const ctrlHandleEl = document.getElementById(`path-handle-control-${id}`);
    const ctrlGuideEl = document.getElementById(`path-guide-control-${id}`);

    // Use the exact SVG viewBox dimensions so handle/arrow coordinates match PathsLayer 100%
    const svgEl = bodyEl?.ownerSVGElement;
    const vbW = svgEl?.viewBox?.baseVal?.width || boardRef.current?.clientWidth || rect.width;
    const vbH = svgEl?.viewBox?.baseVal?.height || boardRef.current?.clientHeight || rect.height;

    const isFreehand = type === 'freehand' && Array.isArray(currentPoints);
    const points = isFreehand ? currentPoints! : strokeToPoints(currentStroke);
    const curved = isFreehand ? false : Boolean(currentStroke.control);
    const geo = buildPathGeometry({ points, type, curved }, vbW, vbH, 1.0);
    const mid = getPathMidpointPx({ points, curved, type }, vbW, vbH);

    if (hitEl) hitEl.setAttribute('d', geo.d);
    if (glowEl) glowEl.setAttribute('d', geo.d);
    if (bodyEl) bodyEl.setAttribute('d', geo.d);
    if (headEl) headEl.setAttribute('points', geo.head || '');
    if (delEl && mid) delEl.setAttribute('transform', `translate(${mid.x}, ${mid.y})`);
    if (isFreehand) return;

    const sx = (currentStroke.start.x / 100) * vbW;
    const sy = (currentStroke.start.y / 100) * vbH;
    const ex = (currentStroke.end.x / 100) * vbW;
    const ey = (currentStroke.end.y / 100) * vbH;

    if (startHandleEl) {
      startHandleEl.setAttribute('cx', String(sx));
      startHandleEl.setAttribute('cy', String(sy));
    }
    if (endHandleEl) {
      endHandleEl.setAttribute('cx', String(ex));
      endHandleEl.setAttribute('cy', String(ey));
    }
    if (currentStroke.control) {
      const cx = (currentStroke.control.x / 100) * vbW;
      const cy = (currentStroke.control.y / 100) * vbH;
      if (ctrlHandleEl) {
        ctrlHandleEl.setAttribute('cx', String(cx));
        ctrlHandleEl.setAttribute('cy', String(cy));
      }
      if (ctrlGuideEl) {
        ctrlGuideEl.setAttribute('d', `M ${sx} ${sy} L ${cx} ${cy} L ${ex} ${ey}`);
      }
    }
  }, []);

  const updateEditedPathFromClient = useCallback((clientX: number, clientY: number) => {
    const edit = editingPathRef.current;
    if (!edit) return;
    const pos = getRelativePosition(clientX, clientY);
    const { mode, initialStroke, startPointer } = edit;

    if (mode === 'body' && edit.initialPoints) {
      const dx = pos.x - startPointer.x;
      const dy = pos.y - startPointer.y;
      const clamp = (v: number) => Math.max(0, Math.min(100, v));
      edit.currentPoints = edit.initialPoints.map(pt => ({ x: clamp(pt.x + dx), y: clamp(pt.y + dy) }));
    } else if (mode === 'start') {
      edit.currentStroke = {
        start: pos,
        control: initialStroke.control ? { ...initialStroke.control } : null,
        end: { ...initialStroke.end },
      };
    } else if (mode === 'end') {
      edit.currentStroke = {
        start: { ...initialStroke.start },
        control: initialStroke.control ? { ...initialStroke.control } : null,
        end: pos,
      };
    } else if (mode === 'control') {
      edit.currentStroke = {
        start: { ...initialStroke.start },
        control: pos,
        end: { ...initialStroke.end },
      };
    } else if (mode === 'body') {
      const dx = pos.x - startPointer.x;
      const dy = pos.y - startPointer.y;
      const clamp = (v: number) => Math.max(0, Math.min(100, v));
      edit.currentStroke = {
        start: { x: clamp(initialStroke.start.x + dx), y: clamp(initialStroke.start.y + dy) },
        control: initialStroke.control
          ? { x: clamp(initialStroke.control.x + dx), y: clamp(initialStroke.control.y + dy) }
          : null,
        end: { x: clamp(initialStroke.end.x + dx), y: clamp(initialStroke.end.y + dy) },
      };
    }

    if (!pathEditRafRef.current) {
      pathEditRafRef.current = requestAnimationFrame(paintEditedPath);
    }
  }, [getRelativePosition, paintEditedPath]);

  const handlePathEditStart = useCallback((
    e: React.PointerEvent,
    id: string,
    mode: 'start' | 'end' | 'control' | 'body'
  ) => {
    e.stopPropagation();
    e.preventDefault();
    captureBoardRect();
    const targetPath = pathsRef.current.find(p => p.id === id);
    if (!targetPath) return;

    const isFreehand = targetPath.type === 'freehand';
    const resolved = resolveStroke(targetPath) || { start: targetPath.points[0], control: null, end: targetPath.points[targetPath.points.length - 1] };
    if (!resolved) return;

    const startPointer = getRelativePosition(e.clientX, e.clientY);
    editingPathRef.current = {
      id,
      mode,
      initialStroke: {
        start: { ...resolved.start },
        control: resolved.control ? { ...resolved.control } : null,
        end: { ...resolved.end },
      },
      ...(isFreehand ? {
        initialPoints: targetPath.points.map(pt => ({ ...pt })),
        currentPoints: targetPath.points.map(pt => ({ ...pt })),
      } : {}),
      startPointer,
      currentStroke: {
        start: { ...resolved.start },
        control: resolved.control ? { ...resolved.control } : null,
        end: { ...resolved.end },
      },
      type: targetPath.type,
    };
    selectPath(id);

    // Attach global window listeners so fast mouse movement outside the SVG stroke never drops or freezes the drag
    const onWindowMove = (ev: PointerEvent) => {
      if (!editingPathRef.current) return;
      updateEditedPathFromClient(ev.clientX, ev.clientY);
    };

    const onWindowUp = () => {
      window.removeEventListener('pointermove', onWindowMove);
      window.removeEventListener('pointerup', onWindowUp);
      window.removeEventListener('pointercancel', onWindowUp);
      if (pathEditRafRef.current) {
        cancelAnimationFrame(pathEditRafRef.current);
        pathEditRafRef.current = null;
      }
      if (editingPathRef.current) {
        const { id: editedId, currentStroke, currentPoints, type } = editingPathRef.current;
        editingPathRef.current = null;
        if (type === 'freehand' && currentPoints) {
          pushHistorySnapshot();
          setBoardState(prev => ({
            ...prev,
            paths: prev.paths.map(p => (p.id === editedId ? { ...p, points: currentPoints } : p)),
          }));
        } else {
          const points = strokeToPoints(currentStroke);
          const curved = Boolean(currentStroke.control);
          pushHistorySnapshot();
          setBoardState(prev => ({
            ...prev,
            paths: prev.paths.map(p => (p.id === editedId ? { ...p, points, curved } : p)),
          }));
        }
      }
      boardRectRef.current = null;
    };

    window.addEventListener('pointermove', onWindowMove);
    window.addEventListener('pointerup', onWindowUp);
    window.addEventListener('pointercancel', onWindowUp);
  }, [captureBoardRect, getRelativePosition, pushHistorySnapshot, selectPath, updateEditedPathFromClient]);

  const clearLivePath = () => {
    livePathRef.current?.setAttribute('d', '');
    liveHeadRef.current?.setAttribute('points', '');
  };

  const handleBoardPointerDown = useCallback((e: React.PointerEvent) => {
    if (toolRef.current === 'draw') {
      captureBoardRect();
      isDrawingRef.current = true;
      const start = getRelativePosition(e.clientX, e.clientY);
      draftPointsRef.current = pathTypeRef.current === 'freehand' ? [start] : [start, start];
      try {
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      } catch {
        // ignore unsupported synthetic pointer capture
      }
      if (pathTypeRef.current === 'freehand' && !drawRafRef.current) {
        drawRafRef.current = requestAnimationFrame(paintLivePath);
      }
    } else if (toolRef.current === 'pointer') {
      setBoardState(prev => (prev.selectedTokenId || prev.selectedShapeId || prev.selectedPathId ? { ...prev, selectedTokenId: null, selectedShapeId: null, selectedPathId: null } : prev));
    }
  }, [captureBoardRect, getRelativePosition, paintLivePath]);

  const handleBoardPointerMove = useCallback((e: React.PointerEvent) => {
    if (editingPathRef.current) {
      const edit = editingPathRef.current;
      const pos = getRelativePosition(e.clientX, e.clientY);
      const { mode, initialStroke, startPointer } = edit;

      if (mode === 'start') {
        edit.currentStroke = {
          start: pos,
          control: initialStroke.control ? { ...initialStroke.control } : null,
          end: { ...initialStroke.end },
        };
      } else if (mode === 'end') {
        edit.currentStroke = {
          start: { ...initialStroke.start },
          control: initialStroke.control ? { ...initialStroke.control } : null,
          end: pos,
        };
      } else if (mode === 'control') {
        edit.currentStroke = {
          start: { ...initialStroke.start },
          control: pos,
          end: { ...initialStroke.end },
        };
      } else if (mode === 'body') {
        const dx = pos.x - startPointer.x;
        const dy = pos.y - startPointer.y;
        const clamp = (v: number) => Math.max(0, Math.min(100, v));
        edit.currentStroke = {
          start: { x: clamp(initialStroke.start.x + dx), y: clamp(initialStroke.start.y + dy) },
          control: initialStroke.control
            ? { x: clamp(initialStroke.control.x + dx), y: clamp(initialStroke.control.y + dy) }
            : null,
          end: { x: clamp(initialStroke.end.x + dx), y: clamp(initialStroke.end.y + dy) },
        };
      }

      if (!pathEditRafRef.current) {
        pathEditRafRef.current = requestAnimationFrame(paintEditedPath);
      }
    } else if (rotatingTokenId.current) {
      const token = tokensRef.current.find(t => t.id === rotatingTokenId.current);
      if (!token) return;
      const pos = getRelativePosition(e.clientX, e.clientY);
      const rect = boardRectRef.current;
      // Use pixel deltas so the angle is correct on non-square pitches
      const dx = (pos.x - token.position.x) * (rect ? rect.width : 1);
      const dy = (pos.y - token.position.y) * (rect ? rect.height : 1);
      let angle = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
      if (angle < 0) angle += 360;
      dragTargetRot.current = angle;
      scheduleDOM();
    } else if (scalingTokenId.current) {
      const token = tokensRef.current.find(t => t.id === scalingTokenId.current);
      const rect = boardRectRef.current;
      if (!token || !rect) return;
      const centerX = rect.left + (token.position.x / 100) * rect.width;
      const centerY = rect.top  + (token.position.y / 100) * rect.height;
      const d = Math.hypot(e.clientX - centerX, e.clientY - centerY);
      // Map: 20px → 0.5x, 120px → 3.0x
      const MIN_DIST = 20, MAX_DIST = 120, MIN_SCALE = 0.5, MAX_SCALE = 3.0;
      const raw = MIN_SCALE + ((d - MIN_DIST) / (MAX_DIST - MIN_DIST)) * (MAX_SCALE - MIN_SCALE);
      dragTargetScale.current = Math.min(MAX_SCALE, Math.max(MIN_SCALE, raw));
      scheduleDOM();
    } else if (draggingTokenId.current) {
      dragTargetPos.current = getRelativePosition(e.clientX, e.clientY);
      scheduleDOM();
    } else if (isDrawingRef.current) {
      const pos = getRelativePosition(e.clientX, e.clientY);
      if (pathTypeRef.current === 'freehand') {
        const pts = draftPointsRef.current;
        const last = pts[pts.length - 1];
        if (last && Math.hypot(pos.x - last.x, pos.y - last.y) < DRAW_DECIMATION_PCT) return;
        pts.push(pos);
        if (!drawRafRef.current) drawRafRef.current = requestAnimationFrame(paintLivePath);
      } else if (arrowModeRef.current === 'straight') {
        const start = draftPointsRef.current[0] || pos;
        draftPointsRef.current = [start, pos];
        if (!drawRafRef.current) drawRafRef.current = requestAnimationFrame(paintLivePath);
      } else {
        const pts = draftPointsRef.current;
        const last = pts[pts.length - 1];
        if (last && Math.hypot(pos.x - last.x, pos.y - last.y) < DRAW_DECIMATION_PCT) return;
        pts.push(pos); // mutate in place: O(1), no array copies
        if (!drawRafRef.current) drawRafRef.current = requestAnimationFrame(paintLivePath);
      }
    }
  }, [getRelativePosition, paintLivePath, paintEditedPath]);

  const handleBoardPointerUp = useCallback((_e?: React.PointerEvent | PointerEvent) => {
    if (rafId.current) { cancelAnimationFrame(rafId.current); rafId.current = null; }
    if (pathEditRafRef.current) { cancelAnimationFrame(pathEditRafRef.current); pathEditRafRef.current = null; }
    setMenuVisible(true);

    if (_e && 'currentTarget' in _e && _e.currentTarget instanceof HTMLElement && 'pointerId' in _e) {
      try {
        if (_e.currentTarget.hasPointerCapture(_e.pointerId)) {
          _e.currentTarget.releasePointerCapture(_e.pointerId);
        }
      } catch {
        // ignore
      }
    }

    if (editingPathRef.current) {
      const { id, currentStroke, currentPoints, type } = editingPathRef.current;
      editingPathRef.current = null;
      if (type === 'freehand' && currentPoints) {
        setBoardState(prev => ({
          ...prev,
          paths: prev.paths.map(p => (p.id === id ? { ...p, points: currentPoints } : p)),
        }));
      } else {
        const points = strokeToPoints(currentStroke);
        const curved = Boolean(currentStroke.control);
        setBoardState(prev => ({
          ...prev,
          paths: prev.paths.map(p => (p.id === id ? { ...p, points, curved } : p)),
        }));
      }
    } else if (rotatingTokenId.current) {
      const id = rotatingTokenId.current, rot = dragTargetRot.current;
      rotatingTokenId.current = null; dragTargetRot.current = null;
      if (rot !== null) setBoardState(prev => ({ ...prev, tokens: prev.tokens.map(t => t.id === id ? { ...t, rotation: rot } : t) }));
    } else if (scalingTokenId.current) {
      const id = scalingTokenId.current, scale = dragTargetScale.current;
      scalingTokenId.current = null; dragTargetScale.current = null;
      if (scale !== null) setBoardState(prev => ({ ...prev, tokens: prev.tokens.map(t => t.id === id ? { ...t, scale } : t) }));
    } else if (draggingTokenId.current) {
      const id = draggingTokenId.current, pos = dragTargetPos.current;
      draggingTokenId.current = null; dragTargetPos.current = null;
      if (pos) setBoardState(prev => ({ ...prev, tokens: prev.tokens.map(t => t.id === id ? { ...t, position: pos } : t) }));
    } else if (isDrawingRef.current) {
      isDrawingRef.current = false;
      if (drawRafRef.current) { cancelAnimationFrame(drawRafRef.current); drawRafRef.current = null; }
      const rawPoints = draftPointsRef.current;
      draftPointsRef.current = [];
      clearLivePath();

      if (pathTypeRef.current === 'freehand') {
        let travel = 0;
        for (let i = 1; i < rawPoints.length; i++) {
          travel += Math.hypot(rawPoints[i].x - rawPoints[i - 1].x, rawPoints[i].y - rawPoints[i - 1].y);
        }
        if (rawPoints.length >= 2 && travel >= 0.45) {
          const points = simplifyFreehandPoints(rawPoints, 0.22);
          const newPathId = uid();
          pushHistorySnapshot();
          setBoardState(prev => ({
            ...prev,
            selectedPathId: null,
            selectedTokenId: null,
            selectedShapeId: null,
            paths: [
              ...prev.paths,
              {
                id: newPathId,
                type: 'freehand',
                isFreehand: true,
                points,
                color: prev.drawingColor,
                strokeWidth: prev.strokeWidth || strokeWidthRef.current || 3.5,
              },
            ],
          }));
        }
      } else if (rawPoints.length >= 2) {
        const isCurve = arrowModeRef.current === 'curve';
        const stroke = fitStroke(rawPoints, isCurve);
        if (stroke && (Math.hypot(stroke.end.x - stroke.start.x, stroke.end.y - stroke.start.y) > 0.5)) {
          const points = strokeToPoints(stroke);
          const curved = Boolean(stroke.control);
          const newPathId = uid();
          pushHistorySnapshot();
          setBoardState(prev => ({
            ...prev,
            selectedPathId: newPathId,
            selectedTokenId: null,
            selectedShapeId: null,
            paths: [...prev.paths, { id: newPathId, type: prev.currentPathType, points, color: prev.drawingColor, curved }]
          }));
        }
      }
    }
    boardRectRef.current = null;
  }, [pushHistorySnapshot]);

  const handleToolChange = useCallback((tool: ToolMode) => {
    setBoardState(prev => ({ ...prev, currentTool: tool, selectedTokenId: null, selectedShapeId: null }));
    rotatingTokenId.current = null;
  }, []);

  // Global pointer-up safety net (registered once; reads the latest handler via ref)
  const pointerUpRef = useRef(handleBoardPointerUp);
  pointerUpRef.current = handleBoardPointerUp;
  useEffect(() => {
    const onUp = (e: PointerEvent) => {
      if (editingPathRef.current || rotatingTokenId.current || draggingTokenId.current || scalingTokenId.current || isDrawingRef.current) {
        pointerUpRef.current(e);
      }
    };
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, []);

  const handleColorChange = useCallback((color: string) => {
    setBoardState(prev => ({ ...prev, drawingColor: color }));
  }, []);

  const handleStrokeWidthChange = useCallback((width: number) => {
    strokeWidthRef.current = width;
    setBoardState(prev => ({ ...prev, strokeWidth: width }));
  }, []);

  const handlePathTypeChange = useCallback((type: DrawingPath['type']) => {
    pathTypeRef.current = type;
    toolRef.current = 'draw';
    setBoardState(prev => ({ ...prev, currentPathType: type, currentTool: 'draw', selectedTokenId: null, selectedShapeId: null, selectedPathId: null }));
  }, []);

  const undoPath = useCallback(() => {
    if (historyRef.current.length > 0) {
      const currentSnap = cloneSnapshot(tokensRef.current, pathsRef.current, shapesRef.current);
      const prevSnap = historyRef.current[historyRef.current.length - 1];
      historyRef.current = historyRef.current.slice(0, -1);
      redoRef.current = [...redoRef.current.slice(-39), currentSnap];
      setHistoryCounts({ undo: historyRef.current.length, redo: redoRef.current.length });
      setBoardState(prev => ({
        ...prev,
        tokens: prevSnap.tokens,
        paths: prevSnap.paths,
        shapes: prevSnap.shapes,
        selectedTokenId: null,
        selectedShapeId: null,
        selectedPathId: null,
      }));
    } else if (pathsRef.current.length > 0) {
      setBoardState(prev => ({ ...prev, paths: prev.paths.slice(0, -1) }));
    }
  }, []);

  const redoPath = useCallback(() => {
    if (redoRef.current.length === 0) return;
    const currentSnap = cloneSnapshot(tokensRef.current, pathsRef.current, shapesRef.current);
    const nextSnap = redoRef.current[redoRef.current.length - 1];
    redoRef.current = redoRef.current.slice(0, -1);
    historyRef.current = [...historyRef.current.slice(-39), currentSnap];
    setHistoryCounts({ undo: historyRef.current.length, redo: redoRef.current.length });
    setBoardState(prev => ({
      ...prev,
      tokens: nextSnap.tokens,
      paths: nextSnap.paths,
      shapes: nextSnap.shapes,
      selectedTokenId: null,
      selectedShapeId: null,
      selectedPathId: null,
    }));
  }, []);

  /** Materials are always dropped at the visual centre of the pitch and switch tool to 'pointer'. */
  const addToken = useCallback((type: BoardToken['type'], defaultLabel?: string): string => {
    const newId = uid();
    pushHistorySnapshot();
    toolRef.current = 'pointer';
    setBoardState(prev => ({
      ...prev,
      currentTool: 'pointer',
      selectedTokenId: newId,
      selectedShapeId: null,
      selectedPathId: null,
      tokens: [
        ...prev.tokens,
        {
          id: newId,
          type,
          label: type === 'text' ? (defaultLabel || 'Nota táctica en campo') : defaultLabel,
          color: type === 'text' ? '#eab308' : undefined,
          width: type === 'text' ? 220 : undefined,
          fontSize: type === 'text' ? 13 : undefined,
          position: { x: 50, y: 50 },
        },
      ],
    }));
    return newId;
  }, [pushHistorySnapshot]);

  const addPlayer = useCallback((team: TeamType, label?: string, playerId?: string, position?: Point, color?: string, playerName?: string) => {
    pushHistorySnapshot();
    toolRef.current = 'pointer';
    setBoardState(prev => {
      const slot = position || findFreeSlot(team, prev.tokens, isF7);
      const autoLabel = label ?? String(prev.tokens.filter(t => t.type === 'player' && t.team === team).length + 1);
      const newId = uid();
      return {
        ...prev,
        currentTool: 'pointer',
        selectedTokenId: newId,
        selectedShapeId: null,
        selectedPathId: null,
        tokens: [...prev.tokens, { id: newId, type: 'player', team, label: autoLabel, playerId, playerName, color, position: slot }]
      };
    });
  }, [isF7, pushHistorySnapshot]);

  const updateToken = useCallback((id: string, updates: Partial<BoardToken>) => {
    pushHistorySnapshot();
    setBoardState(prev => ({ ...prev, tokens: prev.tokens.map(t => t.id === id ? { ...t, ...updates } : t) }));
  }, [pushHistorySnapshot]);

  const updateTeamColor = useCallback((team: 'home' | 'away', color: string) => {
    pushHistorySnapshot();
    setBoardState(prev => ({ ...prev, tokens: prev.tokens.map(t => t.team === team ? { ...t, color } : t) }));
  }, [pushHistorySnapshot]);

  const clearBoard = useCallback(() => {
    pushHistorySnapshot();
    setBoardState(prev => ({ ...prev, tokens: [], paths: [], shapes: [], selectedTokenId: null, selectedShapeId: null, selectedPathId: null }));
    setSavedScenes([]);
    setExerciseMeta({
      id: undefined,
      createdAt: undefined,
      title: '',
      category: 'Posesión',
      duration: 15,
      modality: 'Universal',
      notes: '',
    });
    rotatingTokenId.current = null;
    draggingTokenId.current = null;
    isDrawingRef.current = false;
    draftPointsRef.current = [];
    clearLivePath();
  }, [pushHistorySnapshot]);

  /**
   * Places a full team in a base formation INSIDE ITS OWN HALF.
   * Generic tokens of that team from a previous formation are replaced (no stacking).
   */
  const addFormation = useCallback((team: 'home' | 'away', formationKey: string) => {
    const base = FORMATIONS[formationKey];
    if (!base) return;
    pushHistorySnapshot();
    toolRef.current = 'pointer';
    const stamp = Date.now();
    const newTokens: BoardToken[] = base.map((slot, index) => ({
      id: `${team}-${formationKey}-${stamp}-${index}`,
      type: 'player',
      team,
      label: slot.label,
      position: toOwnHalf(slot.pos, team),
      rotation: 0
    }));
    setBoardState(prev => ({
      ...prev,
      currentTool: 'pointer',
      tokens: [...prev.tokens.filter(t => !(t.type === 'player' && t.team === team && !t.playerId)), ...newTokens],
      selectedTokenId: null
    }));
  }, [pushHistorySnapshot]);

  const deleteSelectedToken = useCallback((idOrEvent?: string | any) => {
    const id = typeof idOrEvent === 'string' ? idOrEvent : undefined;
    pushHistorySnapshot();
    setBoardState(prev => {
      const targetId = id || prev.selectedTokenId;
      if (!targetId) return prev;
      return {
        ...prev,
        tokens: prev.tokens.filter(t => t.id !== targetId),
        selectedTokenId: prev.selectedTokenId === targetId ? null : prev.selectedTokenId
      };
    });
  }, [pushHistorySnapshot]);

  const deleteSelectedShape = useCallback((idOrEvent?: string | any) => {
    const id = typeof idOrEvent === 'string' ? idOrEvent : undefined;
    pushHistorySnapshot();
    setBoardState(prev => {
      const targetId = id || prev.selectedShapeId;
      if (!targetId) return prev;
      return {
        ...prev,
        shapes: prev.shapes.filter(s => s.id !== targetId),
        selectedShapeId: prev.selectedShapeId === targetId ? null : prev.selectedShapeId
      };
    });
  }, [pushHistorySnapshot]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Evitar atajos si estamos escribiendo en inputs o textareas
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      
      // Ctrl + Y / Ctrl + Shift + Z (Rehacer última acción)
      if (
        (e.ctrlKey || e.metaKey) &&
        (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z'))
      ) {
        e.preventDefault();
        redoPath();
        return;
      }

      // Ctrl + Z (Deshacer última acción)
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        undoPath();
        return;
      }
      
      // Delete / Backspace (Eliminar ficha/forma/flecha seleccionada)
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (boardState.selectedTokenId) deleteSelectedToken();
        else if (boardState.selectedShapeId) deleteSelectedShape();
        else if (boardState.selectedPathId) deletePath(boardState.selectedPathId);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [boardState.selectedTokenId, boardState.selectedShapeId, boardState.selectedPathId, deleteSelectedToken, deleteSelectedShape, deletePath, undoPath, redoPath]);

  const duplicateToken = useCallback(() => {
    pushHistorySnapshot();
    setBoardState(prev => {
      const tokenToCopy = prev.tokens.find(t => t.id === prev.selectedTokenId);
      if (!tokenToCopy) return prev;
      const newToken: BoardToken = {
        ...tokenToCopy,
        id: uid(),
        position: { x: Math.min(tokenToCopy.position.x + 4, 96), y: Math.min(tokenToCopy.position.y + 4, 96) }
      };
      return { ...prev, tokens: [...prev.tokens, newToken], selectedTokenId: newToken.id };
    });
  }, [pushHistorySnapshot]);

  const rotateSelectedToken = useCallback((delta: number) => {
    pushHistorySnapshot();
    setBoardState(prev => ({
      ...prev,
      tokens: prev.tokens.map(t => t.id === prev.selectedTokenId ? { ...t, rotation: ((t.rotation || 0) + delta) % 360 } : t)
    }));
  }, [pushHistorySnapshot]);

  const scaleSelectedToken = useCallback((delta: number, id?: string) => {
    pushHistorySnapshot();
    setBoardState(prev => {
      const targetId = id || prev.selectedTokenId;
      if (!targetId) return prev;
      return {
        ...prev,
        tokens: prev.tokens.map(t => {
          if (t.id !== targetId) return t;
          const nextScale = Math.min(3.0, Math.max(0.5, Number(((t.scale || 1) + delta).toFixed(2))));
          return { ...t, scale: nextScale };
        }),
      };
    });
  }, [pushHistorySnapshot]);

  const cloneBoardState = useCallback((rawState: BoardState): BoardState => ({
    tokens: (rawState.tokens || []).map(t => ({ ...t, position: { ...t.position } })),
    paths: (rawState.paths || []).map(p => ({ ...p, points: (p.points || []).map(pt => ({ ...pt })) })),
    shapes: (rawState.shapes || []).map(sh => ({ ...sh, points: (sh.points || []).map(pt => ({ ...pt })) })),
    selectedTokenId: null,
    selectedShapeId: null,
    selectedPathId: null,
    currentTool: rawState.currentTool || 'pointer',
    currentPathType: rawState.currentPathType || 'pass',
    drawingColor: rawState.drawingColor || '#ffffff',
    strokeWidth: rawState.strokeWidth || 3.5,
    laneOverlay: rawState.laneOverlay || 'none',
    arrowMode: rawState.arrowMode || 'straight',
    pitchType: normalizePitchType(rawState.pitchType),
  }), []);

  const saveScene = useCallback((title: string) => {
    const snapshot = cloneBoardState(boardState);
    setSavedScenes(prev => [...prev, { id: uid(), title, timestamp: Date.now(), state: snapshot }]);
  }, [boardState, cloneBoardState]);

  const loadScene = useCallback((sceneOrId: SavedScene | string) => {
    const target = typeof sceneOrId === 'string'
      ? savedScenes.find(s => s.id === sceneOrId)
      : sceneOrId;
    const rawState = target?.state || (target as any)?.boardState;
    if (!rawState) return;
    rotatingTokenId.current = null;
    draggingTokenId.current = null;
    scalingTokenId.current = null;
    isDrawingRef.current = false;
    draftPointsRef.current = [];
    clearLivePath();
    setBoardState(cloneBoardState(rawState));
  }, [savedScenes, cloneBoardState]);

  const deleteScene = useCallback((id: string) => {
    setSavedScenes(prev =>
      prev
        .filter(s => s.id !== id)
        .map((s, idx) => ({
          ...s,
          title: /^Fotograma \d+$/.test(s.title) ? `Fotograma ${idx + 1}` : s.title,
        }))
    );
  }, []);

  const playAnimation = useCallback(() => {
    if (savedScenes.length < 2) return;
    setIsPlaying(true);
    let frameIdx = 0;
    const playNext = () => {
      if (frameIdx >= savedScenes.length) { setIsPlaying(false); return; }
      const rawState = savedScenes[frameIdx]?.state || (savedScenes[frameIdx] as any)?.boardState;
      if (rawState) setBoardState(cloneBoardState(rawState));
      frameIdx++;
      setTimeout(playNext, 1500); // 1.5s per frame transition
    };
    playNext();
  }, [savedScenes, cloneBoardState]);

  const setLaneOverlay = useCallback((overlay: BoardState['laneOverlay']) => {
    setBoardState(prev => ({ ...prev, laneOverlay: overlay }));
  }, []);

  const setPitchType = useCallback((nextPitchType: PitchType) => {
    const normalized = normalizePitchType(nextPitchType);
    setBoardState(prev => ({ ...prev, pitchType: normalized }));
    setSavedScenes(prev =>
      prev.map(scene => ({
        ...scene,
        state: { ...scene.state, pitchType: normalized },
      }))
    );
  }, []);

  return {
    boardRef,
    boardState,
    setBoardState, // Exposing this helps the Canvas directly manipulate shapes
    isPlaying,
    livePathRef,
    liveHeadRef,
    captureBoardRect,
    getRelativePosition,
    handleTokenPointerDown,
    handleBoardPointerDown,
    handleBoardPointerMove,
    handleBoardPointerUp,
    handleToolChange,
    handlePathTypeChange,
    handleColorChange,
    handleStrokeWidthChange,
    undoPath,
    redoPath,
    canUndo: historyCounts.undo > 0 || boardState.paths.length > 0,
    canRedo: historyCounts.redo > 0,
    clearBoard,
    addFormation,
    addToken,
    addPlayer,
    updateToken,
    updateTeamColor,
    deleteSelectedToken,
    duplicateToken,
    deleteSelectedShape,
    setLaneOverlay,
    pitchType: normalizePitchType(boardState.pitchType),
    setPitchType,
    handleRotateStart,
    handleScaleStart,
    rotateSelectedToken,
    scaleSelectedToken,
    pushHistorySnapshot,
    savedScenes,
    saveScene,
    loadScene,
    deleteScene,
    playAnimation,
    deletePath,
    selectPath,
    handlePathEditStart,
    selectedPathId: boardState.selectedPathId || null,
    arrowMode: boardState.arrowMode || 'straight',
    setArrowMode,
    toggleArrowMode,
    exerciseMeta,
    setExerciseMeta
  };
}
