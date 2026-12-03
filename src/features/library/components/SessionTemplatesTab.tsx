import React, { useEffect, useMemo, useState } from 'react';
import { BookMarked, Search } from 'lucide-react';
import { useTeam } from '../../../context/TeamContext';
import { db } from '../../../services/db';
import { DailyPlan } from '../../../components/TrainingPlanner';
import { formatSpanishLongDate } from '../../../shared/utils/dateFormatters';
import { SessionIntensity } from '../../planner/domain/sessionPlanUtils';
import {
  applyTemplateToDatePlan,
  deleteSessionTemplate,
  describeDayOccupation,
  loadSessionTemplates,
  MICROCYCLE_TAGS,
  MicrocycleTag,
  resolvePlanKeyForDate,
  SessionTemplate,
} from '../../planner/services/sessionLibraryService';
import { SessionTemplateCard } from './SessionTemplateCard';
import { SessionTemplateModals } from './SessionTemplateModals';

interface SessionTemplatesTabProps {
  onAppliedToDate?: (dateKey: string) => void;
}

export const SessionTemplatesTab: React.FC<SessionTemplatesTabProps> = ({
  onAppliedToDate,
}) => {
  const { activeTeam } = useTeam();
  const [templates, setTemplates] = useState<SessionTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [microFilter, setMicroFilter] = useState<'Todos' | MicrocycleTag>('Todos');
  const [intensityFilter, setIntensityFilter] = useState<'Todas' | SessionIntensity>('Todas');
  const [previewTemplate, setPreviewTemplate] = useState<SessionTemplate | null>(null);
  const [applyTargetTemplate, setApplyTargetTemplate] = useState<SessionTemplate | null>(null);
  const [targetDateKey, setTargetDateKey] = useState(() => new Date().toISOString().slice(0, 10));
  const [seasonPlan, setSeasonPlan] = useState<Record<string, DailyPlan>>({});
  const [applying, setApplying] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([loadSessionTemplates(activeTeam?.id), db.getSeasonPlan(activeTeam?.id)])
      .then(([tpls, plan]) => {
        if (!active) return;
        setTemplates(tpls);
        setSeasonPlan((plan || {}) as Record<string, DailyPlan>);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [activeTeam?.id]);

  const filtered = useMemo(() => {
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

  const handleDelete = async (tpl: SessionTemplate) => {
    const next = await deleteSessionTemplate(activeTeam?.id, tpl.id);
    setTemplates(next);
    if (previewTemplate?.id === tpl.id) setPreviewTemplate(null);
    setToast(`Plantilla "${tpl.title}" eliminada.`);
  };

  const resolvedOccupation = useMemo(() => {
    if (!applyTargetTemplate || !targetDateKey) {
      return { occupied: false, kind: 'empty' as const, label: '' };
    }
    const { day } = resolvePlanKeyForDate(seasonPlan, targetDateKey, activeTeam?.id);
    return describeDayOccupation(day);
  }, [applyTargetTemplate, targetDateKey, seasonPlan, activeTeam?.id]);

  const handleApplyConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!applyTargetTemplate || !targetDateKey) return;
    setApplying(true);
    try {
      const latestPlan = ((await db.getSeasonPlan(activeTeam?.id)) || {}) as Record<string, DailyPlan>;
      const newDayPlan = applyTemplateToDatePlan({
        template: applyTargetTemplate,
        targetDateKey,
        teamId: activeTeam?.id,
      });
      const nextPlan: Record<string, DailyPlan> = { ...latestPlan, [targetDateKey]: newDayPlan };
      await db.saveSeasonPlan(nextPlan, activeTeam?.id);
      await db.flushSeasonPlan(activeTeam?.id);
      setSeasonPlan(nextPlan);
      setApplyTargetTemplate(null);
      setToast(`Sesión "${applyTargetTemplate.title}" aplicada al ${formatSpanishLongDate(targetDateKey)}.`);
      onAppliedToDate?.(targetDateKey);
    } finally {
      setApplying(false);
    }
  };

  return (
    <div className="space-y-4">
      {toast && (
        <div className="px-4 py-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-[12px] font-medium">
          {toast}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2.5 bg-white border border-slate-200 rounded-xl p-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Buscar sesión por título o notas..."
            className="w-full h-9 pl-8 pr-3 rounded-lg border border-slate-200 bg-slate-50 text-[12.5px] text-slate-900 focus:outline-none focus:border-[#059669] focus:bg-white"
          />
        </div>
        <select
          value={microFilter}
          onChange={e => setMicroFilter(e.target.value as any)}
          className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-[12px] text-slate-700"
        >
          <option value="Todos">Microciclo: Todos</option>
          {MICROCYCLE_TAGS.map(tag => (
            <option key={tag} value={tag}>{tag}</option>
          ))}
        </select>
        <select
          value={intensityFilter}
          onChange={e => setIntensityFilter(e.target.value as any)}
          className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-[12px] text-slate-700"
        >
          <option value="Todas">Intensidad: Todas</option>
          <option value="Baja">Baja</option>
          <option value="Media">Media</option>
          <option value="Alta">Alta</option>
        </select>
      </div>

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-[13px] text-slate-500">
          Cargando sesiones guardadas...
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
          <BookMarked className="w-7 h-7 text-slate-300 mx-auto" />
          <p className="text-[14px] font-semibold text-slate-800">
            No hay sesiones guardadas en tu biblioteca
          </p>
          <p className="text-[12px] text-slate-500 max-w-md mx-auto">
            Abre cualquier sesión en Preparación de Sesiones y pulsa «Guardar en Biblioteca» para reutilizar su estructura y ejercicios en futuras semanas.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(tpl => (
            <SessionTemplateCard
              key={tpl.id}
              template={tpl}
              onPreview={setPreviewTemplate}
              onApply={setApplyTargetTemplate}
              onDelete={t => void handleDelete(t)}
            />
          ))}
        </div>
      )}

      <SessionTemplateModals
        previewTemplate={previewTemplate}
        applyTargetTemplate={applyTargetTemplate}
        targetDateKey={targetDateKey}
        occupation={resolvedOccupation}
        applying={applying}
        onClosePreview={() => setPreviewTemplate(null)}
        onCloseApply={() => setApplyTargetTemplate(null)}
        onChangeTargetDate={setTargetDateKey}
        onConfirmApply={handleApplyConfirm}
      />
    </div>
  );
};
