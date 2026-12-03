import React from 'react';
import { Clock, Layers } from 'lucide-react';
import { formatSpanishShortDate } from '../../../shared/utils/dateFormatters';
import {
  RecentCalendarSessionSummary,
  SessionTemplate,
} from '../services/sessionLibraryService';

interface LoadSessionListItemsProps {
  tab: 'templates' | 'recent';
  loading: boolean;
  templates: SessionTemplate[];
  recentSessions: RecentCalendarSessionSummary[];
  applyingId: string | null;
  onSelectTemplate: (template: SessionTemplate) => Promise<void> | void;
  onSelectRecentSession: (recent: RecentCalendarSessionSummary) => Promise<void> | void;
}

export const LoadSessionListItems: React.FC<LoadSessionListItemsProps> = ({
  tab,
  loading,
  templates,
  recentSessions,
  applyingId,
  onSelectTemplate,
  onSelectRecentSession,
}) => {
  if (loading) {
    return (
      <p className="text-center py-8 text-[13px] text-slate-500">
        Cargando biblioteca de sesiones...
      </p>
    );
  }

  if (tab === 'templates') {
    if (templates.length === 0) {
      return (
        <p className="text-center py-8 text-[13px] text-slate-500">
          No hay plantillas guardadas con estos filtros. Guarda cualquier sesión desde Preparación de Sesiones.
        </p>
      );
    }

    return (
      <>
        {templates.map(tpl => (
          <div
            key={tpl.id}
            className="p-3.5 rounded-xl border border-slate-200 hover:border-emerald-300 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors"
          >
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-[#059669] text-[10px] font-semibold">
                  {tpl.microcycleTag}
                </span>
                <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-medium">
                  {tpl.intensity}
                </span>
                <h4 className="text-[13.5px] font-semibold text-slate-900 truncate">
                  {tpl.title}
                </h4>
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                <span className="flex items-center gap-1 font-mono tabular-nums">
                  <Layers className="w-3 h-3" /> {tpl.taskCount} tareas
                </span>
                <span className="flex items-center gap-1 font-mono tabular-nums">
                  <Clock className="w-3 h-3" /> {tpl.durationMinutes} min
                </span>
              </div>
            </div>
            <button
              type="button"
              disabled={applyingId === tpl.id}
              onClick={() => void onSelectTemplate(tpl)}
              className="h-8 px-3.5 rounded-lg bg-[#059669] hover:bg-emerald-700 text-white text-[12px] font-semibold shrink-0 cursor-pointer disabled:opacity-50"
            >
              {applyingId === tpl.id ? 'Cargando...' : 'Usar Plantilla'}
            </button>
          </div>
        ))}
      </>
    );
  }

  if (recentSessions.length === 0) {
    return (
      <p className="text-center py-8 text-[13px] text-slate-500">
        No hay sesiones recientes del calendario disponibles con estos filtros.
      </p>
    );
  }

  return (
    <>
      {recentSessions.map(item => (
        <div
          key={item.dateKey}
          className="p-3.5 rounded-xl border border-slate-200 hover:border-emerald-300 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors"
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-sky-50 border border-sky-200 text-sky-700 text-[10px] font-semibold">
                {formatSpanishShortDate(item.dateKey, true)}
              </span>
              <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-medium">
                {item.intensity}
              </span>
              <h4 className="text-[13.5px] font-semibold text-slate-900 truncate">
                {item.title}
              </h4>
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
              <span className="flex items-center gap-1 font-mono tabular-nums">
                <Layers className="w-3 h-3" /> {item.taskCount} tareas
              </span>
              <span className="flex items-center gap-1 font-mono tabular-nums">
                <Clock className="w-3 h-3" /> {item.durationMinutes} min
              </span>
            </div>
          </div>
          <button
            type="button"
            disabled={applyingId === item.dateKey}
            onClick={() => void onSelectRecentSession(item)}
            className="h-8 px-3.5 rounded-lg bg-[#059669] hover:bg-emerald-700 text-white text-[12px] font-semibold shrink-0 cursor-pointer disabled:opacity-50"
          >
            {applyingId === item.dateKey ? 'Clonando...' : 'Clonar Día'}
          </button>
        </div>
      ))}
    </>
  );
};
