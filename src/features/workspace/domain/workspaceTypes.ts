import type { WorkspaceMode } from '../../../infrastructure/repositories/workspacePreferenceRepository';

export type CoachView =
  | 'home'
  | 'calendar'
  | 'session-prep'
  | 'roster'
  | 'stats'
  | 'fines'
  | 'match'
  | 'standings'
  | 'tactics'
  | 'library'
  | 'history'
  | 'rivals'
  | 'settings';

export type CoordinatorView =
  | 'coord-overview'
  | 'coord-teams'
  | 'coord-library'
  | 'tactics'
  | 'coord-staff'
  | 'settings';

export type AppView = CoachView | CoordinatorView;

export const COACH_ONLY_VIEWS = new Set<AppView>([
  'home',
  'calendar',
  'session-prep',
  'roster',
  'stats',
  'fines',
  'match',
  'standings',
  'library',
  'history',
  'rivals',
]);

export const COORDINATOR_ONLY_VIEWS = new Set<AppView>([
  'coord-overview',
  'coord-teams',
  'coord-library',
  'coord-staff',
]);

export const VIEW_LABELS: Record<AppView, string> = {
  home: 'Resumen General',
  calendar: 'Planificador de Sesiones',
  'session-prep': 'Preparación de Sesiones',
  roster: 'Plantilla',
  fines: 'Régimen Interno',
  stats: 'Rendimiento y Métricas',
  match: 'Día de Partido',
  standings: 'Clasificación y Liga',
  tactics: 'Pizarra Táctica',
  library: 'Biblioteca de Ejercicios',
  history: 'Historial de Partidos',
  rivals: 'Directorio de Rivales',
  settings: 'Configuración',
  'coord-overview': 'Panel General',
  'coord-teams': 'Equipos del Club',
  'coord-library': 'Biblioteca del Club',
  'coord-staff': 'Cuerpo Técnico',
};

export function resolveDefaultViewForMode(mode: WorkspaceMode): AppView {
  return mode === 'coordinator' ? 'coord-overview' : 'home';
}
