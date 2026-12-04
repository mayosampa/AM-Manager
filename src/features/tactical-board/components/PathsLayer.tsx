import React, { memo, useMemo } from 'react';
import { DrawingPath, ToolMode } from '../../../types';
import { buildPathGeometry, getPathMidpointPx, getPathVisual, resolveStroke } from '../utils/arrowGeometry';
import { PathSelectionControls } from './PathSelectionControls';

interface Props {
  paths: DrawingPath[];
  width: number;
  height: number;
  liveColor: string;
  liveType: DrawingPath['type'];
  liveStrokeWidth?: number;
  livePathRef: React.RefObject<SVGPathElement | null>;
  liveHeadRef: React.RefObject<SVGPolygonElement | null>;
  currentTool?: ToolMode;
  selectedPathId?: string | null;
  onSelectPath?: (id: string | null) => void;
  onDeletePath?: (id: string) => void;
  onEditPathStart?: (e: React.PointerEvent, id: string, mode: 'start' | 'end' | 'control' | 'body') => void;
}

export const PathsLayer = memo(function PathsLayer({
  paths,
  width,
  height,
  liveColor,
  liveType,
  liveStrokeWidth,
  livePathRef,
  liveHeadRef,
  currentTool = 'pointer',
  selectedPathId,
  onSelectPath,
  onDeletePath,
  onEditPathStart,
}: Props) {
  const rendered = useMemo(
    () =>
      paths.map(p => ({
        path: p,
        stroke: p.type === 'freehand' ? null : resolveStroke(p),
        geo: buildPathGeometry(p, width, height, 1.0),
        visual: getPathVisual(p.type, p.strokeWidth),
        midpoint: getPathMidpointPx(p, width, height),
      })),
    [paths, width, height],
  );

  const liveVisual = getPathVisual(liveType, liveStrokeWidth);
  const canInteractWithPath = currentTool === 'pointer' || currentTool === 'eraser';

  return (
    <g>
      {rendered.map(({ path, stroke, geo, visual, midpoint }) => {
        const isSelected = selectedPathId === path.id;
        const startPx = stroke ? { x: (stroke.start.x / 100) * width, y: (stroke.start.y / 100) * height } : null;
        const endPx = stroke ? { x: (stroke.end.x / 100) * width, y: (stroke.end.y / 100) * height } : null;
        const ctrlPx = stroke?.control ? { x: (stroke.control.x / 100) * width, y: (stroke.control.y / 100) * height } : null;

        return (
          <g key={path.id} className={canInteractWithPath ? 'cursor-pointer group/arrow' : 'pointer-events-none'}>
            <path
              id={`path-hit-${path.id}`}
              d={geo.d}
              fill="none"
              stroke="transparent"
              strokeWidth={Math.max(22, visual.strokeWidth + 16)}
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ touchAction: 'none' }}
              className={
                canInteractWithPath
                  ? `pointer-events-auto ${
                      currentTool === 'eraser'
                        ? 'cursor-pointer'
                        : isSelected
                        ? 'cursor-move'
                        : 'cursor-grab active:cursor-grabbing'
                    }`
                  : 'pointer-events-none'
              }
              onPointerDown={e => {
                if (!canInteractWithPath) return;
                e.stopPropagation();
                e.preventDefault();
                if (currentTool === 'eraser') {
                  onDeletePath?.(path.id);
                  return;
                }
                if (onEditPathStart) {
                  onEditPathStart(e, path.id, 'body');
                } else {
                  onSelectPath?.(path.id);
                }
              }}
              onPointerEnter={e => {
                if (currentTool === 'eraser' && e.buttons === 1) {
                  onDeletePath?.(path.id);
                }
              }}
              onClick={e => {
                if (!canInteractWithPath) return;
                e.stopPropagation();
                if (currentTool === 'eraser') {
                  onDeletePath?.(path.id);
                  return;
                }
                onSelectPath?.(path.id);
              }}
              onContextMenu={e => {
                if (!canInteractWithPath) return;
                e.preventDefault();
                e.stopPropagation();
                onSelectPath?.(path.id);
              }}
            />

            {isSelected && (
              <path
                id={`path-glow-${path.id}`}
                d={geo.d}
                fill="none"
                stroke="rgba(255, 255, 255, 0.45)"
                strokeWidth={visual.strokeWidth + 5}
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
                className="pointer-events-none"
              />
            )}

            <path
              id={`path-body-${path.id}`}
              d={geo.d}
              fill="none"
              stroke={path.color}
              strokeWidth={isSelected ? visual.strokeWidth + 1.4 : visual.strokeWidth}
              strokeDasharray={visual.dash}
              strokeLinecap="round"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
              className="pointer-events-none"
            />

            {geo.head && (
              <polygon
                id={`path-head-${path.id}`}
                points={geo.head}
                fill={path.color}
                stroke={path.color}
                strokeWidth={isSelected ? 1.5 : 1}
                strokeLinejoin="round"
                className="pointer-events-none"
              />
            )}

            {isSelected && (
              <PathSelectionControls
                path={path}
                startPx={startPx}
                endPx={endPx}
                ctrlPx={ctrlPx}
                midpoint={midpoint}
                onEditPathStart={onEditPathStart}
                onDeletePath={onDeletePath}
                onSelectPath={onSelectPath}
              />
            )}
          </g>
        );
      })}

      <path
        ref={livePathRef}
        fill="none"
        stroke={liveColor}
        strokeWidth={liveVisual.strokeWidth}
        strokeDasharray={liveVisual.dash}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
        className="pointer-events-none"
      />
      <polygon
        ref={liveHeadRef}
        fill={liveColor}
        stroke={liveColor}
        strokeWidth={1}
        strokeLinejoin="round"
        className="pointer-events-none"
      />
    </g>
  );
});
