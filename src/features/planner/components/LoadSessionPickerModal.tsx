import React, { useEffect, useMemo, useState } from 'react';
import { BookMarked, Calendar, Search, X } from 'lucide-react';
import { DailyPlan } from '../../../components/TrainingPlanner';
import { SessionIntensity } from '../domain/sessionPlanUtils';
import { formatSpanishShortDate } from '../../../shared/utils/dateFormatters';
import {
  getRecentCalendarSessions,
  loadSessionTemplates,
  MICROCYCLE_TAGS,
  MicrocycleTag,
  RecentCalendarSessionSummary,
  SessionTemplate,
} from '../services/sessionLibraryService';
import { LoadSessionListItems } from './LoadSessionListItems';

interface LoadSessionPickerModalProps {
  isOpen: boolean;
  targetDateKey: string;
  seasonPlan: Record<string, DailyPlan>;
  teamId?: string;
  onClose: () => void;
  onSelectTemplate: (template: SessionTemplate) => Promise<void> | void;
  onSelectRecentSession: (recent: RecentCalendarSessionSummary) => Promise<void> | void;
}

export const LoadSessionPickerModal: React.FC<LoadSessionPickerModalProps> = ({
  isOpen,
  targetDateKey,
  seasonPlan,
  teamId,
  onClose,
  onSelectTemplate,
  onSelectRecentSession,
}) => {
  const [tab, setTab] = useState<'templates' | 'recent'>('templates');
  const [templates, setTemplates] = useState<SessionTemplate[]>([]);
  const [loading, setLoading] = useState(false);
  const [applyingId, setApplyingId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [microFilter, setMicroFilter] = useState<'Todos' | MicrocycleTag>('Todos');
  const [intensityFilter, setIntensityFilter] = useState<'Todas' | SessionIntensity>('Todas');

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setLoading(true);
    loadSessionTemplates(teamId)
      .then(list => {
        if (active) setTemplates(list);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isOpen, teamId]);

  const recentSessions = useMemo(
    () => getRecentCalendarSessions(seasonPlan, teamId, targetDateKey),
    [seasonPlan, teamId, targetDateKey],
  );

  const filteredTemplates = useMemo(() => {
    const q = search.trim().toLowerCase();
    return templates.filter(tpl => {
      if (microFilter !== 'Todos' && tpl.microcycleTag !== microFilter) return false;
      if (intensityFilter !== 'Todas' && tpl.intensity !== intensityFilter) return false;
      if (q && !tpl.title.toLowerCase().includes(q) && !(tpl.notes || '').toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [templates, search, microFilter, intensityFilter]);

  const filteredRecent = useMemo(() => {
    const q = search.trim().toLowerCase();
    return recentSessions.filter(item => {
      if (intensityFilter !== 'Todas' && item.intensity !== intensityFilter) return false;
      if (q && !item.title.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [recentSessions, search, intensityFilter]);

  if (!isOpen) return null;

  const handleSelect = async (key: string, fn: () => Promise<void> | void) => {
    setApplyingId(key);
    try {
      await fn();
    } finally {
      setApplyingId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white border border-slate-200 rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh] text-slate-900"
        onClick={e => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="text-[16px] font-semibold text-slate-900">
              Cargar Sesión en {formatSpanishShortDate(targetDateKey)}
            </h3>
            <p className="text-[11.5px] text-slate-500">
              Clona las fases y tareas sin copiar asistencia ni convocatorias
            </p>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 pt-3 pb-3 border-b border-slate-200 bg-slate-50/70 space-y-2.5">
          <div className="inline-flex p-1 bg-slate-100 border border-slate-200 rounded-lg gap-1">
            <button type="button" onClick={() => setTab('templates')} className={`h-8 px-3 rounded-md text-[12px] font-semibold flex items-center gap-1.5 cursor-pointer ${tab === 'templates' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'}`}>
              <BookMarked className="w-3.5 h-3.5 text-[#059669]" />
              <span>Plantillas guardadas ({templates.length})</span>
            </button>
            <button type="button" onClick={() => setTab('recent')} className={`h-8 px-3 rounded-md text-[12px] font-semibold flex items-center gap-1.5 cursor-pointer ${tab === 'recent' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'}`}>
              <Calendar className="w-3.5 h-3.5 text-sky-600" />
              <span>Sesiones recientes ({recentSessions.length})</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[12px]">
            <div className="relative flex-1 min-w-[180px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input type="text" value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar por título o contenido..." className="w-full h-8 pl-8 pr-3 rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:border-[#059669]" />
            </div>
            {tab === 'templates' && (
              <select value={microFilter} onChange={e => setMicroFilter(e.target.value as any)} className="h-8 px-2.5 rounded-lg border border-slate-300 bg-white text-slate-700">
                <option value="Todos">Microciclo: Todos</option>
                {MICROCYCLE_TAGS.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            )}
            <select value={intensityFilter} onChange={e => setIntensityFilter(e.target.value as any)} className="h-8 px-2.5 rounded-lg border border-slate-300 bg-white text-slate-700">
              <option value="Todas">Intensidad: Todas</option>
              <option value="Baja">Baja</option>
              <option value="Media">Media</option>
              <option value="Alta">Alta</option>
            </select>
          </div>
        </div>

        <div className="p-4 overflow-y-auto flex-1 space-y-2.5">
          <LoadSessionListItems
            tab={tab}
            loading={loading}
            templates={filteredTemplates}
            recentSessions={filteredRecent}
            applyingId={applyingId}
            onSelectTemplate={tpl => handleSelect(tpl.id, () => onSelectTemplate(tpl))}
            onSelectRecentSession={item => handleSelect(item.dateKey, () => onSelectRecentSession(item))}
          />
        </div>
      </div>
    </div>
  );
};
