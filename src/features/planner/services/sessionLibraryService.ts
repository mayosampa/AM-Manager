import { DailyPlan } from '../../../components/TrainingPlanner';
import { db } from '../../../services/db';
import {
  cloneSessionExercisesForTarget,
  getEffectiveSessionPhases,
  SessionIntensity,
  SessionPhaseItem,
  summarizeSessionMaterial,
  syncDayPlanWithPhases,
} from '../domain/sessionPlanUtils';

export type MicrocycleTag = 'MD-4' | 'MD-3' | 'MD-2' | 'MD-1' | 'MD+1' | 'General';

export const MICROCYCLE_TAGS: MicrocycleTag[] = [
  'MD-4',
  'MD-3',
  'MD-2',
  'MD-1',
  'MD+1',
  'General',
];

export interface SessionTemplate {
  id: string;
  teamId: string;
  title: string;
  microcycleTag: MicrocycleTag;
  intensity: SessionIntensity;
  notes?: string;
  primaryObjective?: string;
  secondaryObjective?: string;
  material?: string;
  durationMinutes: number;
  taskCount: number;
  phases: SessionPhaseItem[];
  createdAt: string;
  updatedAt: string;
}

export interface RecentCalendarSessionSummary {
  dateKey: string;
  planKey: string;
  title: string;
  intensity: SessionIntensity;
  taskCount: number;
  durationMinutes: number;
  material: string;
  phases: SessionPhaseItem[];
  primaryObjective?: string;
  secondaryObjective?: string;
  notes: string;
}

export interface DayOccupationInfo {
  occupied: boolean;
  kind: 'empty' | 'rest' | 'session' | 'match';
  label: string;
}

const templatesStorageKey = (teamId?: string) => `session_templates_${teamId || 'default'}`;

const createLocalId = () => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `tpl_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
};

export function deepCloneBoardState<T>(boardState: T): T {
  if (!boardState || typeof boardState !== 'object') return boardState;
  try {
    if (typeof structuredClone === 'function') {
      return structuredClone(boardState);
    }
  } catch {
    // fallback JSON clone for serializable tactical board DTOs
  }
  return JSON.parse(JSON.stringify(boardState)) as T;
}

export function deepClonePhasesWithFreshIds(phases: SessionPhaseItem[]): SessionPhaseItem[] {
  return (phases || []).map(phase => ({
    ...phase,
    exercises: (phase.exercises || []).map(ex => {
      const clonedList = cloneSessionExercisesForTarget([
        {
          ...ex,
          boardState: ex.boardState ? deepCloneBoardState(ex.boardState) : undefined,
        },
      ]);
      return clonedList[0];
    }),
  }));
}

function summarizePhases(phases: SessionPhaseItem[]) {
  const allExercises = phases.flatMap(p => p.exercises || []);
  const taskCount = allExercises.length;
  const durationMinutes = allExercises.reduce(
    (sum, ex) => sum + (Number(ex.duration) || 0),
    0,
  );
  const material = summarizeSessionMaterial(allExercises);
  return { taskCount, durationMinutes, material };
}

export async function loadSessionTemplates(teamId?: string): Promise<SessionTemplate[]> {
  try {
    const raw = await db.getAppState(templatesStorageKey(teamId));
    if (!Array.isArray(raw)) return [];
    return raw.filter(item => item && typeof item.id === 'string');
  } catch {
    return [];
  }
}

export async function saveSessionTemplate(
  teamId: string | undefined,
  template: SessionTemplate,
): Promise<SessionTemplate[]> {
  const current = await loadSessionTemplates(teamId);
  const idx = current.findIndex(t => t.id === template.id);
  const next =
    idx >= 0
      ? current.map((t, i) => (i === idx ? template : t))
      : [template, ...current];
  const key = templatesStorageKey(teamId);
  await db.saveAppState(key, next);
  await db.flushAppState(key);
  return next;
}

export async function deleteSessionTemplate(
  teamId: string | undefined,
  templateId: string,
): Promise<SessionTemplate[]> {
  const current = await loadSessionTemplates(teamId);
  const next = current.filter(t => t.id !== templateId);
  const key = templatesStorageKey(teamId);
  await db.saveAppState(key, next);
  await db.flushAppState(key);
  return next;
}

export function createTemplateFromDayPlan(params: {
  teamId?: string;
  dayPlan: DailyPlan;
  title: string;
  microcycleTag: MicrocycleTag;
  intensity: SessionIntensity;
  notes?: string;
}): SessionTemplate {
  const effectivePhases = getEffectiveSessionPhases(params.dayPlan);
  const clonedPhases = deepClonePhasesWithFreshIds(effectivePhases);
  const { taskCount, durationMinutes, material } = summarizePhases(clonedPhases);
  const now = new Date().toISOString();

  return {
    id: createLocalId(),
    teamId: params.teamId || 'default',
    title: params.title.trim() || 'Sesión sin título',
    microcycleTag: params.microcycleTag,
    intensity: params.intensity,
    notes: params.notes?.trim() || '',
    primaryObjective: params.dayPlan?.primaryObjective || '',
    secondaryObjective: params.dayPlan?.secondaryObjective || '',
    material: params.dayPlan?.material?.trim() || material,
    durationMinutes,
    taskCount,
    phases: clonedPhases,
    createdAt: now,
    updatedAt: now,
  };
}

export function applyTemplateToDatePlan(params: {
  template: SessionTemplate;
  targetDateKey: string;
  teamId?: string;
}): DailyPlan {
  const freshPhases = deepClonePhasesWithFreshIds(params.template.phases);
  const synced = syncDayPlanWithPhases(freshPhases);
  return {
    dateString: params.targetDateKey,
    type: 'training',
    teamId: params.teamId,
    sessionTitle: params.template.title,
    intensity: params.template.intensity,
    material: params.template.material || '',
    primaryObjective: params.template.primaryObjective || '',
    secondaryObjective: params.template.secondaryObjective || '',
    notes: params.template.notes || '',
    isRestDay: false,
    isMatchDay: false,
    playersNeeded: 22,
    attendedPlayers: [],
    absentPlayers: [],
    customPhases: synced.customPhases,
    plannedExercises: synced.plannedExercises,
  };
}

export function cloneCalendarSessionToDatePlan(params: {
  sourceDayPlan: DailyPlan;
  targetDateKey: string;
  teamId?: string;
  preserveAttendance?: boolean;
}): DailyPlan {
  const effectivePhases = getEffectiveSessionPhases(params.sourceDayPlan);
  const freshPhases = deepClonePhasesWithFreshIds(effectivePhases);
  const synced = syncDayPlanWithPhases(freshPhases);
  const keepAttendance = Boolean(params.preserveAttendance);
  const sourceTitle =
    params.sourceDayPlan?.sessionTitle ||
    params.sourceDayPlan?.primaryObjective ||
    'Sesión de entrenamiento';

  return {
    dateString: params.targetDateKey,
    type: 'training',
    teamId: params.teamId || params.sourceDayPlan?.teamId,
    sessionTitle: sourceTitle,
    intensity: (params.sourceDayPlan?.intensity as SessionIntensity) || 'Media',
    material: params.sourceDayPlan?.material || '',
    primaryObjective: params.sourceDayPlan?.primaryObjective || '',
    secondaryObjective: params.sourceDayPlan?.secondaryObjective || '',
    notes: params.sourceDayPlan?.notes || '',
    isRestDay: false,
    isMatchDay: false,
    playersNeeded: params.sourceDayPlan?.playersNeeded || 22,
    attendedPlayers:
      keepAttendance && Array.isArray(params.sourceDayPlan?.attendedPlayers)
        ? [...params.sourceDayPlan.attendedPlayers]
        : [],
    absentPlayers:
      keepAttendance && Array.isArray(params.sourceDayPlan?.absentPlayers)
        ? [...params.sourceDayPlan.absentPlayers]
        : [],
    customPhases: synced.customPhases,
    plannedExercises: synced.plannedExercises,
  };
}

export function resolvePlanKeyForDate(
  seasonPlan: Record<string, DailyPlan>,
  dateKey: string,
  teamId?: string,
): { activeKey: string; day: DailyPlan | undefined } {
  const scopedKey = teamId ? `${teamId}_${dateKey}` : dateKey;
  if (seasonPlan[dateKey]) {
    return { activeKey: dateKey, day: seasonPlan[dateKey] };
  }
  if (seasonPlan[scopedKey]) {
    return { activeKey: scopedKey, day: seasonPlan[scopedKey] };
  }
  return { activeKey: dateKey, day: undefined };
}

export function describeDayOccupation(day?: DailyPlan | null): DayOccupationInfo {
  if (!day || typeof day !== 'object') {
    return { occupied: false, kind: 'empty', label: 'Día libre' };
  }
  if (day.isMatchDay || day.type === 'match') {
    const opp = day.opponent || day.matchDetails?.opponent || 'Rival';
    return {
      occupied: true,
      kind: 'match',
      label: `Partido oficial vs ${opp}`,
    };
  }
  if (day.isRestDay) {
    return { occupied: false, kind: 'rest', label: 'Día de descanso' };
  }
  const hasTasks =
    (Array.isArray(day.plannedExercises) && day.plannedExercises.length > 0) ||
    (Array.isArray(day.customPhases) &&
      day.customPhases.some(p => Array.isArray(p?.exercises) && p.exercises.length > 0));
  const hasTitle = Boolean(String(day.sessionTitle || day.primaryObjective || '').trim());
  if (hasTasks || hasTitle) {
    const labelTitle = String(day.sessionTitle || day.primaryObjective || 'Sesión existente').trim();
    return {
      occupied: true,
      kind: 'session',
      label: `Sesión existente: "${labelTitle}"`,
    };
  }
  return { occupied: false, kind: 'empty', label: 'Día libre' };
}

export function getRecentCalendarSessions(
  seasonPlan: Record<string, DailyPlan> | undefined,
  teamId?: string,
  excludeDateKey?: string,
): RecentCalendarSessionSummary[] {
  if (!seasonPlan) return [];
  const results: RecentCalendarSessionSummary[] = [];
  const seenDates = new Set<string>();

  Object.entries(seasonPlan).forEach(([planKey, rawDay]) => {
    if (!rawDay || typeof rawDay !== 'object') return;
    const day = rawDay as DailyPlan;
    if (day.isMatchDay || day.type === 'match' || day.isRestDay) return;
    if (teamId && day.teamId && day.teamId !== teamId) return;

    const extractedDate =
      day.dateString ||
      (planKey.includes('_') ? planKey.split('_').pop() || '' : planKey);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(extractedDate)) return;
    if (excludeDateKey && extractedDate === excludeDateKey) return;
    if (seenDates.has(extractedDate)) return;

    const phases = getEffectiveSessionPhases(day);
    const { taskCount, durationMinutes, material } = summarizePhases(phases);
    const title = String(day.sessionTitle || day.primaryObjective || '').trim();
    if (taskCount === 0 && !title) return;

    seenDates.add(extractedDate);
    results.push({
      dateKey: extractedDate,
      planKey,
      title: title || 'Sesión de entrenamiento',
      intensity: (day.intensity as SessionIntensity) || 'Media',
      taskCount,
      durationMinutes,
      material: day.material || material,
      phases,
      primaryObjective: day.primaryObjective || '',
      secondaryObjective: day.secondaryObjective || '',
      notes: day.notes || '',
    });
  });

  return results.sort((a, b) => b.dateKey.localeCompare(a.dateKey));
}
