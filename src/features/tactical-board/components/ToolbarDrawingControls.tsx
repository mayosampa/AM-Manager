import React from 'react';
import {
  ArrowRight, Box, Circle, Eraser, Minus, MousePointer2,
  MoveRight, Pencil, Spline, TrendingUp, Triangle, Type,
} from 'lucide-react';
import { useBoardManager } from '../controllers/useBoardManager';

const COLORS = [
  '#ffffff', '#ef4444', '#3b82f6', '#22c55e', '#eab308',
  '#a855f7', '#f97316', '#14b8a6', '#000000',
];

const STROKE_PRESETS = [
  { width: 2, label: 'Fino', dotClass: 'w-1.5 h-1.5' },
  { width: 3.5, label: 'Medio', dotClass: 'w-2.5 h-2.5' },
  { width: 6, label: 'Grueso', dotClass: 'w-3.5 h-3.5' },
];

interface ToolbarDrawingControlsProps {
  manager: ReturnType<typeof useBoardManager>;
}

export const ToolbarDrawingControls: React.FC<ToolbarDrawingControlsProps> = ({
  manager,
}) => {
  const {
    boardState,
    handleToolChange,
    handlePathTypeChange,
    handleColorChange,
    handleStrokeWidthChange,
    addToken,
    arrowMode,
    setArrowMode,
    toggleArrowMode,
  } = manager;

  const isFreehandActive =
    boardState.currentTool === 'draw' && boardState.currentPathType === 'freehand';
  const isCurveMode = (arrowMode || 'straight') === 'curve';
  const activeStrokeWidth = boardState.strokeWidth || 3.5;

  const toolBtn = (active: boolean, activeCls = 'bg-[#059669] text-white shadow-xs') =>
    `h-9 px-2 rounded-md text-xs font-semibold transition-colors flex items-center gap-1 shrink-0 cursor-pointer ${
      active ? activeCls : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <div className="flex items-center gap-1 shrink-0">
      <button
        type="button"
        onClick={() => handleToolChange('pointer')}
        className={toolBtn(boardState.currentTool === 'pointer')}
        title="Seleccionar y Mover Fichas o Trazos"
      >
        <MousePointer2 className="w-4 h-4" />
        <span className="hidden xl:inline">Selección</span>
      </button>

      <button
        type="button"
        onClick={() => handleToolChange(boardState.currentTool === 'eraser' ? 'pointer' : 'eraser')}
        className={toolBtn(boardState.currentTool === 'eraser', 'bg-red-600 text-white shadow-xs')}
        title="Goma de Borrar (toca cualquier trazo, flecha, ficha, nota o zona)"
      >
        <Eraser className="w-4 h-4" />
        <span className="hidden 2xl:inline">Goma</span>
      </button>

      <div className="w-px h-6 bg-slate-200 mx-0.5 shrink-0" />

      <button
        type="button"
        onClick={() => handlePathTypeChange('freehand')}
        className={toolBtn(isFreehandActive)}
        title="Lápiz (Mano alzada · dedo, stylus o ratón)"
      >
        <Pencil className="w-4 h-4" />
        <span className="hidden sm:inline">Lápiz</span>
      </button>

      {isFreehandActive && (
        <div
          className="flex items-center gap-0.5 px-1 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 shrink-0"
          title="Grosor del trazo"
        >
          {STROKE_PRESETS.map(p => (
            <button
              key={p.width}
              type="button"
              onClick={() => handleStrokeWidthChange(p.width)}
              className={`h-7 w-7 rounded flex items-center justify-center cursor-pointer transition-colors ${
                Math.abs(activeStrokeWidth - p.width) < 0.5
                  ? 'bg-[#059669] text-white'
                  : 'text-slate-600 hover:bg-emerald-100'
              }`}
              title={`Grosor ${p.label}`}
            >
              <span className={`rounded-full bg-current ${p.dotClass}`} />
            </button>
          ))}
        </div>
      )}

      <button
        type="button"
        onClick={() => {
          setArrowMode('straight');
          handlePathTypeChange('pass');
        }}
        className={toolBtn(boardState.currentTool === 'draw' && boardState.currentPathType === 'pass' && !isCurveMode)}
        title="Flecha Continua (Pase)"
      >
        <ArrowRight className="w-4 h-4" />
        <span className="hidden 2xl:inline">Pase</span>
      </button>

      <button
        type="button"
        onClick={() => handlePathTypeChange('run')}
        className={toolBtn(boardState.currentTool === 'draw' && boardState.currentPathType === 'run')}
        title="Flecha Discontinua (Movimiento / Desmarque)"
      >
        <TrendingUp className="w-4 h-4" />
        <span className="hidden 2xl:inline">Desmarque</span>
      </button>

      <button
        type="button"
        onClick={() => handlePathTypeChange('dribble')}
        className={toolBtn(boardState.currentTool === 'draw' && boardState.currentPathType === 'dribble')}
        title="Flecha de Conducción"
      >
        <MoveRight className="w-4 h-4" />
        <span className="hidden 2xl:inline">Conducción</span>
      </button>

      <button
        type="button"
        onClick={() => {
          toggleArrowMode();
          if (boardState.currentTool !== 'draw' || boardState.currentPathType === 'freehand') {
            handlePathTypeChange('pass');
          }
        }}
        className={`h-9 px-2 rounded-md text-[11px] font-bold border transition-colors flex items-center gap-1 shrink-0 cursor-pointer ${
          isCurveMode
            ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
            : 'bg-slate-50 text-slate-600 border-slate-200 hover:text-slate-900'
        }`}
        title={isCurveMode ? 'Modo Curva Activo (clic para Recta)' : 'Activar Flecha Curva'}
      >
        <Spline className="w-3.5 h-3.5" />
        <span>{isCurveMode ? 'Curva' : 'Recta'}</span>
      </button>

      <div className="w-px h-6 bg-slate-200 mx-0.5 shrink-0" />

      <button type="button" onClick={() => handleToolChange('rectangle')} className={toolBtn(boardState.currentTool === 'rectangle')} title="Zona Rectangular">
        <Box className="w-4 h-4" />
      </button>
      <button type="button" onClick={() => handleToolChange('circle')} className={toolBtn(boardState.currentTool === 'circle')} title="Zona Circular">
        <Circle className="w-4 h-4" />
      </button>
      <button type="button" onClick={() => handleToolChange('polygon')} className={toolBtn(boardState.currentTool === 'polygon')} title="Polígono Libre">
        <Triangle className="w-4 h-4" />
      </button>
      <button type="button" onClick={() => handleToolChange('line')} className={toolBtn(boardState.currentTool === 'line')} title="Línea Recta">
        <Minus className="w-4 h-4" />
      </button>
      <button
        type="button"
        onClick={() => addToken('text', 'Nota táctica en campo')}
        className="h-9 w-9 rounded-md transition-colors text-slate-600 hover:bg-amber-50 hover:text-amber-600 flex items-center justify-center shrink-0 cursor-pointer"
        title="Añadir Nota Táctica en Campo"
      >
        <Type className="w-4 h-4" />
      </button>

      <div className="w-px h-6 bg-slate-200 mx-0.5 shrink-0" />

      <div className="flex items-center gap-1 px-1 shrink-0">
        {COLORS.map(color => (
          <button
            key={color}
            type="button"
            onClick={() => handleColorChange(color)}
            className={`w-4.5 h-4.5 shrink-0 rounded-full border transition-transform hover:scale-125 cursor-pointer ${
              boardState.drawingColor === color ? 'border-slate-900 ring-2 ring-[#059669] scale-110' : 'border-slate-300'
            }`}
            style={{ backgroundColor: color }}
            title="Color de dibujo"
          />
        ))}
      </div>
    </div>
  );
};
