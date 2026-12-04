import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BoardState, DrawingPath, Point } from '../../../types';
import {
  buildFreehandSvgPath,
  simplifyFreehandPoints,
} from '../utils/arrowGeometry';

const uid = () => Math.random().toString(36).substring(2, 9);

export function useFreehandSketchOverlay(
  initialBoardState: BoardState,
  boardRef: React.RefObject<HTMLDivElement | null>,
  livePathRef: React.RefObject<SVGPathElement | null>,
) {
  const [boardState, setBoardState] = useState<BoardState>(initialBoardState);
  const [sketchTool, setSketchTool] = useState<'none' | 'pencil' | 'eraser'>('none');
  const [sketchColor, setSketchColor] = useState<string>('#eab308');
  const [sketchWidth, setSketchWidth] = useState<number>(3.5);
  const [undoStack, setUndoStack] = useState<DrawingPath[][]>([]);
  const [redoStack, setRedoStack] = useState<DrawingPath[][]>([]);

  const isDrawingRef = useRef(false);
  const draftPointsRef = useRef<Point[]>([]);
  const rectRef = useRef<DOMRect | null>(null);
  const rafRef = useRef<number | null>(null);
  const basePathsRef = useRef<DrawingPath[]>(initialBoardState?.paths || []);

  useEffect(() => {
    setBoardState(initialBoardState);
    basePathsRef.current = initialBoardState?.paths || [];
    setUndoStack([]);
    setRedoStack([]);
  }, [initialBoardState]);

  const toRelative = useCallback((clientX: number, clientY: number): Point => {
    const r = rectRef.current || boardRef.current?.getBoundingClientRect() || null;
    if (!r || r.width === 0 || r.height === 0) return { x: 0, y: 0 };
    return {
      x: Math.max(0, Math.min(100, ((clientX - r.left) / r.width) * 100)),
      y: Math.max(0, Math.min(100, ((clientY - r.top) / r.height) * 100)),
    };
  }, [boardRef]);

  const paintLive = useCallback(() => {
    rafRef.current = null;
    const r = rectRef.current;
    const el = livePathRef.current;
    if (!r || !el || draftPointsRef.current.length === 0) return;
    el.setAttribute('d', buildFreehandSvgPath(draftPointsRef.current, r.width, r.height));
  }, [livePathRef]);

  const commitPaths = useCallback((nextPaths: DrawingPath[]) => {
    setBoardState(prev => {
      setUndoStack(u => [...u.slice(-29), prev?.paths || []]);
      setRedoStack([]);
      return { ...prev, paths: nextPaths };
    });
  }, []);

  const onPointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (sketchTool !== 'pencil') return;
    e.preventDefault();
    rectRef.current = boardRef.current?.getBoundingClientRect() || null;
    const start = toRelative(e.clientX, e.clientY);
    draftPointsRef.current = [start];
    isDrawingRef.current = true;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    if (!rafRef.current) rafRef.current = requestAnimationFrame(paintLive);
  }, [sketchTool, boardRef, toRelative, paintLive]);

  const onPointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDrawingRef.current) return;
    const pos = toRelative(e.clientX, e.clientY);
    const pts = draftPointsRef.current;
    const last = pts[pts.length - 1];
    if (last && Math.hypot(pos.x - last.x, pos.y - last.y) < 0.38) return;
    pts.push(pos);
    if (!rafRef.current) rafRef.current = requestAnimationFrame(paintLive);
  }, [toRelative, paintLive]);

  const finishStroke = useCallback((e?: React.PointerEvent<HTMLDivElement>) => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (e) {
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // ignore
      }
    }
    livePathRef.current?.setAttribute('d', '');
    const raw = draftPointsRef.current;
    draftPointsRef.current = [];
    rectRef.current = null;

    let travel = 0;
    for (let i = 1; i < raw.length; i++) {
      travel += Math.hypot(raw[i].x - raw[i - 1].x, raw[i].y - raw[i - 1].y);
    }
    if (raw.length >= 2 && travel >= 0.45) {
      const simplified = simplifyFreehandPoints(raw, 0.22);
      const next: DrawingPath = {
        id: `fh_${uid()}`,
        type: 'freehand',
        isFreehand: true,
        points: simplified,
        color: sketchColor,
        strokeWidth: sketchWidth,
      };
      commitPaths([...(boardState?.paths || []), next]);
    }
  }, [boardState?.paths, commitPaths, livePathRef, sketchColor, sketchWidth]);

  const deletePath = useCallback((id: string) => {
    commitPaths((boardState?.paths || []).filter(p => p.id !== id));
  }, [boardState?.paths, commitPaths]);

  const undo = useCallback(() => {
    setUndoStack(prevUndo => {
      if (prevUndo.length === 0) return prevUndo;
      const target = prevUndo[prevUndo.length - 1];
      setBoardState(curr => {
        setRedoStack(r => [...r.slice(-29), curr?.paths || []]);
        return { ...curr, paths: target };
      });
      return prevUndo.slice(0, -1);
    });
  }, []);

  const redo = useCallback(() => {
    setRedoStack(prevRedo => {
      if (prevRedo.length === 0) return prevRedo;
      const target = prevRedo[prevRedo.length - 1];
      setBoardState(curr => {
        setUndoStack(u => [...u.slice(-29), curr?.paths || []]);
        return { ...curr, paths: target };
      });
      return prevRedo.slice(0, -1);
    });
  }, []);

  const clearFreehandStrokes = useCallback(() => {
    commitPaths(basePathsRef.current);
  }, [commitPaths]);

  return {
    boardState,
    setBoardState,
    sketchTool,
    setSketchTool,
    sketchColor,
    setSketchColor,
    sketchWidth,
    setSketchWidth,
    canUndo: undoStack.length > 0,
    canRedo: redoStack.length > 0,
    onPointerDown,
    onPointerMove,
    finishStroke,
    deletePath,
    undo,
    redo,
    clearFreehandStrokes,
  };
}
