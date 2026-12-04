import React from 'react';
import { Eraser, Pencil, Redo, Trash2, Undo } from 'lucide-react';

const SKETCH_COLORS = ['#ffffff', '#eab308', '#ef4444', '#3b82f6', '#22c55e', '#000000'];
const STROKE_WIDTHS = [
  { value: 2, label: 'Fino', dotClass: 'w-1.5 h-1.5' },
  { value: 3.5, label: 'Medio', dotClass: 'w-2.5 h-2.5' },
  { value: 6, label: 'Grueso', dotClass: 'w-3.5 h-3.5' },
];

interface FreehandSketchToolbarProps {
  sketchTool: 'none' | 'pencil' | 'eraser';
  sketchColor: string;
  sketchWidth: number;
  canUndo: boolean;
  canRedo: boolean;
  onChangeTool: (tool: 'none' | 'pencil' | 'eraser') => void;
  onChangeColor: (color: string) => void;
  onChangeWidth: (w: number) => void;
  onUndo: () => void;
  onRedo: () => void;
  onClearStrokes: () => void;
}

export const FreehandSketchToolbar: React.FC<FreehandSketchToolbarProps> = ({
  sketchTool,
  sketchColor,
  sketchWidth,
  canUndo,
  canRedo,
  onChangeTool,
  onChangeColor,
  onChangeWidth,
  onUndo,
  onRedo,
  onClearStrokes,
}) => {
  return (
    <div className="mb-3 px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => onChangeTool(sketchTool === 'pencil' ? 'none' : 'pencil')}
          className={`h-8 px-2.5 rounded-md text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
            sketchTool === 'pencil'
              ? 'bg-[#059669] text-white'
              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
          }`}
          title="Dibujar indicaciones a mano alzada sobre el ejercicio"
        >
          <Pencil className="w-3.5 h-3.5" />
          <span>Lápiz</span>
        </button>

        <button
          type="button"
          onClick={() => onChangeTool(sketchTool === 'eraser' ? 'none' : 'eraser')}
          className={`h-8 px-2.5 rounded-md text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
            sketchTool === 'eraser'
              ? 'bg-red-600 text-white'
              : 'bg-white border border-slate-200 text-slate-700 hover:bg-red-50 hover:text-red-600'
          }`}
          title="Tocar trazo o flecha para borrar"
        >
          <Eraser className="w-3.5 h-3.5" />
          <span>Goma</span>
        </button>

        <div className="flex items-center gap-0.5 px-1 py-0.5 rounded-md bg-white border border-slate-200">
          {STROKE_WIDTHS.map(item => (
            <button
              key={item.value}
              type="button"
              onClick={() => onChangeWidth(item.value)}
              className={`h-7 w-7 rounded flex items-center justify-center cursor-pointer ${
                Math.abs(sketchWidth - item.value) < 0.5
                  ? 'bg-[#059669] text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
              title={`Grosor ${item.label}`}
            >
              <span className={`rounded-full bg-current ${item.dotClass}`} />
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 px-1">
          {SKETCH_COLORS.map(c => (
            <button
              key={c}
              type="button"
              onClick={() => {
                onChangeColor(c);
                if (sketchTool !== 'pencil') onChangeTool('pencil');
              }}
              className={`w-4.5 h-4.5 rounded-full border cursor-pointer transition-transform hover:scale-110 ${
                sketchColor === c ? 'border-slate-900 ring-2 ring-[#059669]' : 'border-slate-300'
              }`}
              style={{ backgroundColor: c }}
              title="Color de lápiz"
            />
          ))}
        </div>
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          className="h-8 px-2 rounded-md bg-white border border-slate-200 text-slate-700 text-xs font-medium flex items-center gap-1 disabled:opacity-40 cursor-pointer"
          title="Deshacer último trazo"
        >
          <Undo className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={onRedo}
          disabled={!canRedo}
          className="h-8 px-2 rounded-md bg-white border border-slate-200 text-slate-700 text-xs font-medium flex items-center gap-1 disabled:opacity-40 cursor-pointer"
          title="Rehacer trazo"
        >
          <Redo className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={onClearStrokes}
          className="h-8 px-2.5 rounded-md bg-white border border-slate-200 text-slate-600 hover:text-red-600 hover:bg-red-50 text-xs font-medium flex items-center gap-1 cursor-pointer"
          title="Restaurar trazos originales del ejercicio"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Restaurar</span>
        </button>
      </div>
    </div>
  );
};
