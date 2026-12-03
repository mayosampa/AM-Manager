import React from 'react';
import { CalendarPlus, Clock, Eye, Layers, Trash2 } from 'lucide-react';
import { SessionTemplate } from '../../planner/services/sessionLibraryService';

interface SessionTemplateCardProps {
  template: SessionTemplate;
  onPreview: (tpl: SessionTemplate) => void;
  onApply: (tpl: SessionTemplate) => void;
  onDelete: (tpl: SessionTemplate) => void;
}

export const SessionTemplateCard: React.FC<SessionTemplateCardProps> = ({
  template: tpl,
  onPreview,
  onApply,
  onDelete,
}) => {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-3 hover:border-emerald-300 transition-colors">
      <div>
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-1.5">
            <span className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-[#059669] text-[10.5px] font-semibold">
              {tpl.microcycleTag}
            </span>
            <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10.5px] font-medium">
              {tpl.intensity}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onDelete(tpl)}
            title="Eliminar plantilla"
            className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
        <h3 className="text-[14px] font-semibold text-slate-900 line-clamp-2">
          {tpl.title}
        </h3>
        <div className="mt-2 flex flex-wrap items-center gap-3 text-[11.5px] text-slate-500">
          <span className="flex items-center gap-1 font-mono tabular-nums">
            <Layers className="w-3.5 h-3.5" /> {tpl.taskCount} tareas
          </span>
          <span className="flex items-center gap-1 font-mono tabular-nums">
            <Clock className="w-3.5 h-3.5" /> {tpl.durationMinutes} min
          </span>
        </div>
        <div className="mt-2.5 flex flex-wrap gap-1">
          {tpl.phases.map(p => (
            <span
              key={p.id}
              className="px-2 py-0.5 rounded bg-slate-50 border border-slate-200 text-[10.5px] text-slate-600"
            >
              {p.title} ({p.exercises?.length || 0})
            </span>
          ))}
        </div>
      </div>
      <div className="pt-2 border-t border-slate-100 flex items-center gap-2">
        <button
          type="button"
          onClick={() => onPreview(tpl)}
          className="h-8 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[11.5px] font-medium flex items-center gap-1.5 cursor-pointer"
        >
          <Eye className="w-3.5 h-3.5" />
          <span>Ver fases</span>
        </button>
        <button
          type="button"
          onClick={() => onApply(tpl)}
          className="h-8 px-3 rounded-lg bg-[#059669] hover:bg-emerald-700 text-white text-[11.5px] font-semibold flex items-center gap-1.5 flex-1 justify-center cursor-pointer"
        >
          <CalendarPlus className="w-3.5 h-3.5" />
          <span>Aplicar a fecha</span>
        </button>
      </div>
    </div>
  );
};
