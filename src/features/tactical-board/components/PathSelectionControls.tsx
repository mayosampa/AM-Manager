import React from 'react';
import { DrawingPath, Point } from '../../../types';

interface PathSelectionControlsProps {
  path: DrawingPath;
  startPx: Point | null;
  endPx: Point | null;
  ctrlPx: Point | null;
  midpoint: Point | null;
  onEditPathStart?: (
    e: React.PointerEvent,
    id: string,
    mode: 'start' | 'end' | 'control' | 'body'
  ) => void;
  onDeletePath?: (id: string) => void;
  onSelectPath?: (id: string | null) => void;
}

export const PathSelectionControls: React.FC<PathSelectionControlsProps> = ({
  path,
  startPx,
  endPx,
  ctrlPx,
  midpoint,
  onEditPathStart,
  onDeletePath,
  onSelectPath,
}) => {
  const isFreehand = path.type === 'freehand';
  const strokeColor = path.color === '#ffffff' ? '#10b981' : path.color;

  return (
    <g data-export-exclude="true">
      {!isFreehand && startPx && endPx && ctrlPx && (
        <path
          id={`path-guide-control-${path.id}`}
          d={`M ${startPx.x} ${startPx.y} L ${ctrlPx.x} ${ctrlPx.y} L ${endPx.x} ${endPx.y}`}
          fill="none"
          stroke="rgba(255,255,255,0.4)"
          strokeWidth={1.2}
          strokeDasharray="3 3"
          className="pointer-events-none"
        />
      )}

      {!isFreehand && startPx && (
        <circle
          id={`path-handle-start-${path.id}`}
          cx={startPx.x}
          cy={startPx.y}
          r={7}
          fill="#ffffff"
          stroke={strokeColor}
          strokeWidth={3}
          className="pointer-events-auto cursor-grab active:cursor-grabbing"
          onPointerDown={e => {
            e.stopPropagation();
            e.preventDefault();
            onEditPathStart?.(e, path.id, 'start');
          }}
          onClick={e => e.stopPropagation()}
        />
      )}

      {!isFreehand && endPx && (
        <circle
          id={`path-handle-end-${path.id}`}
          cx={endPx.x}
          cy={endPx.y}
          r={7}
          fill="#ffffff"
          stroke={strokeColor}
          strokeWidth={3}
          className="pointer-events-auto cursor-grab active:cursor-grabbing"
          onPointerDown={e => {
            e.stopPropagation();
            e.preventDefault();
            onEditPathStart?.(e, path.id, 'end');
          }}
          onClick={e => e.stopPropagation()}
        />
      )}

      {!isFreehand && ctrlPx && (
        <circle
          id={`path-handle-control-${path.id}`}
          cx={ctrlPx.x}
          cy={ctrlPx.y}
          r={7}
          fill="#fef08a"
          stroke="#ca8a04"
          strokeWidth={2.5}
          className="pointer-events-auto cursor-grab active:cursor-grabbing"
          onPointerDown={e => {
            e.stopPropagation();
            e.preventDefault();
            onEditPathStart?.(e, path.id, 'control');
          }}
          onClick={e => e.stopPropagation()}
        />
      )}

      {midpoint && (
        <g
          id={`path-del-${path.id}`}
          transform={`translate(${midpoint.x}, ${midpoint.y})`}
          className="cursor-pointer pointer-events-auto"
          onPointerDown={e => {
            e.stopPropagation();
            e.preventDefault();
          }}
          onClick={e => {
            e.stopPropagation();
            e.preventDefault();
            onDeletePath?.(path.id);
            onSelectPath?.(null);
          }}
        >
          <circle r={13} fill="rgba(0, 0, 0, 0.45)" cy={1.5} />
          <circle r={12} fill="#ef4444" stroke="#ffffff" strokeWidth={1.5} />
          <path d="M -4 -4 L 4 4 M 4 -4 L -4 4" stroke="#ffffff" strokeWidth={2} strokeLinecap="round" className="pointer-events-none" />
        </g>
      )}
    </g>
  );
};
