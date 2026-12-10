import {
  DEFAULT_STAT_METRICS,
  type DisciplineRulesConfig,
  type FedStandingRow,
  type FedTeamRef,
  type OfficialCompetitionLink,
  type SancionCompactaUrl,
  type StatMetricsConfig,
  type Team,
} from '../types';
import type { StandingsZoneConfig } from '../features/rfaf/services/leagueProjectionService';
import type { PerformanceStatsConfig } from '../features/performance/domain/statsCatalog';
import { db } from '../services/db';
import { supabase } from '../services/supabase';
import { cacheService } from '../services/cacheService';
import { resolveInitialTeamDefaultsFromUser } from '../services/userProfileService';

export const DEFAULT_CATEGORIES = [
  'Calentamiento',
  'Posesión',
  'Transiciones',
  'Ataque',
  'Defensa',
  'Táctica',
  'Partidos',
];

/**
 * Ajustes del equipo. NO existen como columnas de `teams`: se persisten en el JSON de
 * `season_plan` bajo la clave `settings_<teamId>` y se hidratan en `activeTeam`.
 */
export interface TeamSettings {
  crestUrl: string;
  /** @deprecated Conservado opcionalmente solo para retrocompatibilidad JSON. */
  defaultFormation?: string;
  homeStadium?: string;
  whatsappTemplate?: string;
  exerciseCategories?: string[];
  statMetrics?: StatMetricsConfig;
  /** Fuente única de verdad de columnas y umbral por defecto en Rendimiento. */
  performanceStatsConfig?: PerformanceStatsConfig;
  /** Reglas internas de ciclo de amarillas y sanciones del equipo (100% interno). */
  disciplineRules?: DisciplineRulesConfig;
  rfafLink?: {
    competicion: string;
    grupo: string;
    clubRfaf: string;
    competitionUrl?: string;
    teamRef?: FedTeamRef;
    lastJornada?: string;
    lastSyncAt?: string;
    lastCalendarSyncAt?: string;
    lastStandingsSyncAt?: string;
    unmatchedSanciones?: SancionCompactaUrl[];
    standings?: FedStandingRow[];
  };
  officialCompetitionLink?: OfficialCompetitionLink;
  standingsZones?: StandingsZoneConfig;
}

export const DEFAULT_SETTINGS: TeamSettings = {
  crestUrl: '',
  statMetrics: DEFAULT_STAT_METRICS,
  disciplineRules: { enabled: true, yellowCycleLimit: 5, countedMatchTypes: ['Liga'] },
};

export const settingsKey = (teamId: string) => `settings_${teamId}`;
export const legacyCategoriesKey = (teamId: string) => `categories_${teamId}`;
export const localMetricsKey = (teamId: string) => `am_stat_metrics_${teamId}`;

export function readLocalStatMetrics(teamId?: string): StatMetricsConfig {
  if (!teamId) return DEFAULT_STAT_METRICS;
  const cached = cacheService.get<Partial<StatMetricsConfig> | null>(localMetricsKey(teamId), null);
  return cached ? { ...DEFAULT_STAT_METRICS, ...cached } : DEFAULT_STAT_METRICS;
}

function sanitizeLegacyTeamRow(t: Team): Team {
  if (typeof t.name === 'object' || (typeof t.name === 'string' && t.name.startsWith('{'))) {
    let restored: Team = { ...t, name: 'Equipo Restaurado' };
    try {
      const parsed = typeof t.name === 'string' ? JSON.parse(t.name) : (t.name as any);
      if (parsed.activeCallUp) restored = { ...restored, activeCallUp: parsed.activeCallUp };
      if (parsed.whatsappTemplate) {
        const key = settingsKey(t.id);
        db.getAppState(key)
          .then(current =>
            db.saveAppState(key, { ...DEFAULT_SETTINGS, ...(current || {}), whatsappTemplate: parsed.whatsappTemplate })
          )
          .catch(console.error);
      }
    } catch {
      // Nombre irrecuperable: se mantiene 'Equipo Restaurado'
    }
    db.saveTeam(restored).catch(console.error);
    return restored;
  }
  return t;
}

async function isCurrentUserCoordinator(userId: string | null, userMeta: Record<string, any> | undefined): Promise<boolean> {
  if (userMeta?.coach_role === 'coordinador') return true;
  if (!userId) return false;
  try {
    const { data } = await supabase
      .from('club_members')
      .select('role')
      .eq('user_id', userId)
      .in('role', ['owner', 'coordinator'])
      .limit(1);
    return Array.isArray(data) && data.length > 0;
  } catch {
    return false;
  }
}

export async function loadOwnTeamsForCurrentUser(): Promise<{ ownTeams: Team[]; currentUserId: string | null }> {
  const { data: authData } = await supabase.auth.getUser().catch(() => ({ data: { user: null } }));
  const authUser = authData?.user ?? null;
  const currentUserId = authUser?.id ?? null;

  const loaded = await db.getTeams();
  const sanitized = loaded.map(sanitizeLegacyTeamRow);
  const ownTeams = currentUserId
    ? sanitized.filter(t => !t.ownerUserId || t.ownerUserId === currentUserId)
    : sanitized;

  cacheService.set('teams', ownTeams);

  if (ownTeams.length > 0) {
    return { ownTeams, currentUserId };
  }

  const coordinator = await isCurrentUserCoordinator(currentUserId, authUser?.user_metadata);
  if (coordinator) {
    // Coordinador puro sin equipos propios: NO autogenerar un equipo ficticio.
    return { ownTeams: [], currentUserId };
  }

  const { initialTeamName, initialModality } = resolveInitialTeamDefaultsFromUser(authUser);
  const defaultTeam: Team = {
    id:
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `team-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: initialTeamName,
    modality: initialModality,
    ownerUserId: currentUserId || undefined,
    players: [],
  };
  await db.saveTeam(defaultTeam);
  return { ownTeams: [defaultTeam], currentUserId };
}

export async function loadMergedTeamSettings(activeTeamId: string): Promise<TeamSettings> {
  const [stored, legacyCategories] = await Promise.all([
    db.getAppState(settingsKey(activeTeamId)),
    db.getAppState(legacyCategoriesKey(activeTeamId)),
    db.getSeasonPlan(activeTeamId).catch(() => ({})),
    db.getMatches(activeTeamId).catch(() => []),
  ]);

  const localMetrics = readLocalStatMetrics(activeTeamId);
  const merged: TeamSettings = {
    ...DEFAULT_SETTINGS,
    ...(stored || {}),
    statMetrics: {
      ...DEFAULT_STAT_METRICS,
      ...localMetrics,
      ...(stored?.statMetrics || {}),
    },
  };
  if (merged.statMetrics) {
    cacheService.set(localMetricsKey(activeTeamId), merged.statMetrics);
  }
  if (
    !(merged.exerciseCategories && merged.exerciseCategories.length > 0) &&
    Array.isArray(legacyCategories) &&
    legacyCategories.length > 0
  ) {
    merged.exerciseCategories = legacyCategories;
  }
  return merged;
}

export function splitTeamUpdatesAndSettings(updates: Partial<Team>): {
  teamPatch: Partial<Team>;
  settingsPatch: Partial<TeamSettings>;
} {
  const { crestUrl, defaultFormation, homeStadium, whatsappTemplate, exerciseCategories, ...teamPatch } = updates;
  const settingsPatch: Partial<TeamSettings> = {};
  if (crestUrl !== undefined) settingsPatch.crestUrl = crestUrl;
  if (defaultFormation !== undefined) settingsPatch.defaultFormation = defaultFormation;
  if (homeStadium !== undefined) settingsPatch.homeStadium = homeStadium;
  if (whatsappTemplate !== undefined) settingsPatch.whatsappTemplate = whatsappTemplate;
  if (exerciseCategories !== undefined) settingsPatch.exerciseCategories = exerciseCategories;
  return { teamPatch, settingsPatch };
}

export function buildTeamId(): string {
  return typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `team-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

