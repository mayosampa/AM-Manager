import type {
  DisciplineRulesConfig,
  FedStandingRow,
  MatchRecord,
  Player,
  StatMetricsConfig,
} from '../../../types';
import type { PlayerStatsAggregated } from '../../../services/playerStatsAggregator';
import { calculateTeamDiscipline, type DisciplineStatus } from '../../discipline/domain/disciplineCalculator';
import { computeOnPitchImpact } from './onPitchImpactCalculator';

export type StatsCategoryId =
  | 'participation'
  | 'attack'
  | 'defense_discipline'
  | 'training_rating'
  | 'on_pitch_impact';

export type PerformanceColumnKey =
  | 'pj'
  | 'starts'
  | 'subs'
  | 'startPct'
  | 'minutes'
  | 'minPerMatch'
  | 'goals'
  | 'assists'
  | 'ga'
  | 'minPerGoal'
  | 'gaPer90'
  | 'cleanSheets'
  | 'yellows'
  | 'reds'
  | 'yellowCycle'
  | 'rating'
  | 'trainingAttendance'
  | 'gfPer90'
  | 'gcPer90'
  | 'balancePer90'
  | 'onOff'
  | 'deltaPtsPer90';

export interface PerformanceStatsConfig {
  columns: Record<PerformanceColumnKey, boolean>;
  defaultImpactMinMinutes: number;
}

export interface StatCatalogItem {
  key: PerformanceColumnKey;
  category: StatsCategoryId;
  shortLabel: string;
  label: string;
  description: string;
  recommended: boolean;
}

export interface StatCatalogGroup {
  id: StatsCategoryId;
  title: string;
  description: string;
}

export const STATS_CATALOG_GROUPS: StatCatalogGroup[] = [
  { id: 'participation', title: 'Participación', description: 'Presencia, titularidades y carga de minutos.' },
  { id: 'attack', title: 'Ataque', description: 'Producción goleadora, asistencias y eficiencia ofensiva.' },
  { id: 'defense_discipline', title: 'Defensa y Disciplina', description: 'Porterías a cero, tarjetas y ciclo de apercibimiento.' },
  { id: 'training_rating', title: 'Entrenamiento y Valoración', description: 'Regularidad diaria y nota media de partidos.' },
  { id: 'on_pitch_impact', title: "Impacto en el Campo (/ 90')", description: 'Rendimiento colectivo del equipo con el jugador sobre el césped.' },
];

export const STATS_CATALOG_ITEMS: StatCatalogItem[] = [
  { key: 'pj', category: 'participation', shortLabel: 'PJ', label: 'Partidos Jugados', description: 'Total de partidos con minutos disputados.', recommended: true },
  { key: 'starts', category: 'participation', shortLabel: 'Tit.', label: 'Titularidades', description: 'Veces que partió en el once inicial.', recommended: true },
  { key: 'subs', category: 'participation', shortLabel: 'Sup.', label: 'Suplencias', description: 'Participaciones saliendo desde el banquillo.', recommended: false },
  { key: 'startPct', category: 'participation', shortLabel: '% Tit.', label: '% Titularidad', description: 'Porcentaje de titularidades sobre partidos jugados.', recommended: false },
  { key: 'minutes', category: 'participation', shortLabel: 'Min', label: 'Minutos totales', description: 'Minutos acumulados en competición.', recommended: true },
  { key: 'minPerMatch', category: 'participation', shortLabel: 'Min/P', label: 'Minutos por partido', description: 'Promedio de minutos por partido jugado.', recommended: false },

  { key: 'goals', category: 'attack', shortLabel: 'Goles', label: 'Goles', description: 'Goles anotados por el jugador.', recommended: true },
  { key: 'assists', category: 'attack', shortLabel: 'Asist.', label: 'Asistencias', description: 'Asistencias de gol registradas.', recommended: true },
  { key: 'ga', category: 'attack', shortLabel: 'G+A', label: 'Participación directa', description: 'Suma de goles y asistencias.', recommended: true },
  { key: 'minPerGoal', category: 'attack', shortLabel: 'Min/Gol', label: 'Minutos por gol', description: 'Frecuencia anotadora en minutos.', recommended: false },
  { key: 'gaPer90', category: 'attack', shortLabel: "G+A / 90'", label: "G+A por 90'", description: 'Goles y asistencias normalizados cada 90 minutos.', recommended: false },

  { key: 'cleanSheets', category: 'defense_discipline', shortLabel: 'P. Cero', label: 'Porterías a cero', description: 'Partidos jugados sin encajar goles.', recommended: true },
  { key: 'yellows', category: 'defense_discipline', shortLabel: 'TA', label: 'Amarillas', description: 'Tarjetas amarillas acumuladas.', recommended: true },
  { key: 'reds', category: 'defense_discipline', shortLabel: 'TR', label: 'Rojas', description: 'Tarjetas rojas recibidas.', recommended: true },
  { key: 'yellowCycle', category: 'defense_discipline', shortLabel: 'Ciclo TA', label: 'Ciclo de Tarjetas', description: 'Ciclo interno X/5 y alerta Apercibido/Sancionado.', recommended: true },

  { key: 'rating', category: 'training_rating', shortLabel: 'Val.', label: 'Valoración media', description: 'Nota media de evaluaciones pospartido.', recommended: true },
  { key: 'trainingAttendance', category: 'training_rating', shortLabel: '% Asist.', label: '% Asistencia entrenos', description: 'Asistencia acumulada en sesiones.', recommended: true },

  { key: 'gfPer90', category: 'on_pitch_impact', shortLabel: "GF/90'", label: "GF / 90' en campo", description: 'Goles del equipo contigo en campo cada 90 min.', recommended: false },
  { key: 'gcPer90', category: 'on_pitch_impact', shortLabel: "GC/90'", label: "GC / 90' en campo", description: 'Goles encajados contigo en campo cada 90 min.', recommended: false },
  { key: 'balancePer90', category: 'on_pitch_impact', shortLabel: "Bal./90'", label: "Balance / 90'", description: "Diferencia GF - GC en campo cada 90'.", recommended: true },
  { key: 'onOff', category: 'on_pitch_impact', shortLabel: 'On/Off', label: 'Diferencial On/Off', description: "Balance con el jugador menos balance sin él (/ 90').", recommended: false },
  { key: 'deltaPtsPer90', category: 'on_pitch_impact', shortLabel: "Var. pts/90'", label: "Var. puntos / 90'", description: 'Ganancia neta de puntos en campo cada 90 min.', recommended: false },
];

export const RECOMMENDED_PERFORMANCE_COLUMNS: Record<PerformanceColumnKey, boolean> = STATS_CATALOG_ITEMS.reduce(
  (acc, item) => {
    acc[item.key] = item.recommended;
    return acc;
  },
  {} as Record<PerformanceColumnKey, boolean>
);

export const DEFAULT_IMPACT_MIN_MINUTES = 90;

export function createRecommendedPerformanceStatsConfig(): PerformanceStatsConfig {
  return {
    columns: { ...RECOMMENDED_PERFORMANCE_COLUMNS },
    defaultImpactMinMinutes: DEFAULT_IMPACT_MIN_MINUTES,
  };
}

export function resolvePerformanceStatsConfig(
  saved?: PerformanceStatsConfig | null,
  legacyMetrics?: StatMetricsConfig | null
): PerformanceStatsConfig {
  const baseCols: Record<PerformanceColumnKey, boolean> = { ...RECOMMENDED_PERFORMANCE_COLUMNS };
  if (!saved?.columns && legacyMetrics) {
    if (legacyMetrics.minutes === false) { baseCols.minutes = false; baseCols.minPerMatch = false; }
    if (legacyMetrics.assists === false) { baseCols.assists = false; baseCols.ga = false; baseCols.gaPer90 = false; }
    if (legacyMetrics.cleanSheets === false) baseCols.cleanSheets = false;
    if (legacyMetrics.cards === false) { baseCols.yellows = false; baseCols.reds = false; }
  }
  const mergedCols = { ...baseCols, ...(saved?.columns || {}) };
  const minRaw = Number(saved?.defaultImpactMinMinutes);
  const defaultImpactMinMinutes = Number.isFinite(minRaw) && minRaw >= 0 && minRaw <= 999 ? Math.round(minRaw) : DEFAULT_IMPACT_MIN_MINUTES;
  return { columns: mergedCols, defaultImpactMinMinutes };
}

export interface EnrichedPlayerPerformanceRow {
  playerId: string;
  number: number;
  name: string;
  pj: number;
  starts: number;
  subs: number;
  startPct: number;
  minutes: number;
  minPerMatch: number;
  goals: number;
  assists: number;
  ga: number;
  minPerGoal: number | null;
  gaPer90: number;
  cleanSheets: number;
  yellows: number;
  reds: number;
  cycleYellows: number;
  cycleLimit: number;
  disciplineStatus: DisciplineStatus;
  yellowCycleSortValue: number;
  rating: number;
  trainingAttendance: number;
  impactMinutes: number;
  gfPer90: number | null;
  gcPer90: number | null;
  balancePer90: number | null;
  onOff: number | null;
  deltaPtsPer90: number | null;
  base: PlayerStatsAggregated;
}

export function buildEnrichedPerformanceRows(params: {
  baseStats: PlayerStatsAggregated[];
  players: Player[];
  matches: MatchRecord[];
  teamId: string;
  modality: 'F7' | 'F11';
  standings?: FedStandingRow[];
  disciplineRules?: DisciplineRulesConfig | null;
}): EnrichedPlayerPerformanceRow[] {
  const { baseStats, players, matches, teamId, modality, standings, disciplineRules } = params;
  const disciplineMap = calculateTeamDiscipline(players || [], matches || [], disciplineRules);
  const impactReport = computeOnPitchImpact({
    players: players || [],
    matches: matches || [],
    teamId,
    teamModality: modality,
    standings: standings || [],
    filters: { matchType: 'all', venue: 'all', opponentTier: 'all', minMinutes: 0 },
    showOnlyActive: false,
  });
  const impactById = new Map(impactReport.players.map(p => [String(p.playerId), p.all]));

  return (baseStats || []).map(b => {
    const subs = Math.max(0, b.matches - b.starts);
    const startPct = b.matches > 0 ? Math.round((b.starts / b.matches) * 100) : 0;
    const ga = b.goals + b.assists;
    const minPerGoal = b.goals > 0 && b.minutesPlayed > 0 ? Math.round(b.minutesPlayed / b.goals) : null;
    const gaPer90 = b.minutesPlayed > 0 ? Number(((ga * 90) / b.minutesPlayed).toFixed(2)) : 0;
    const disc = disciplineMap[b.playerId];
    const cycleYellows = disc?.cycleYellows ?? 0;
    const cycleLimit = disc?.cycleLimit ?? (disciplineRules?.yellowCycleLimit || 5);
    const disciplineStatus: DisciplineStatus = disc?.status ?? 'normal';
    const statusBoost = disciplineStatus === 'sancionado' ? 200 : disciplineStatus === 'apercibido' ? 100 : 0;
    const imp = impactById.get(String(b.playerId));
    const hasImpact = Boolean(imp && imp.minutes > 0);

    return {
      playerId: b.playerId,
      number: b.number,
      name: b.name,
      pj: b.matches,
      starts: b.starts,
      subs,
      startPct,
      minutes: b.minutesPlayed,
      minPerMatch: b.avgMinutes,
      goals: b.goals,
      assists: b.assists,
      ga,
      minPerGoal,
      gaPer90,
      cleanSheets: b.cleanSheets,
      yellows: b.yellows,
      reds: b.reds,
      cycleYellows,
      cycleLimit,
      disciplineStatus,
      yellowCycleSortValue: statusBoost + cycleYellows,
      rating: b.averageRating,
      trainingAttendance: b.trainingAttendance,
      impactMinutes: imp?.minutes ?? 0,
      gfPer90: hasImpact ? imp!.gfPer90 : null,
      gcPer90: hasImpact ? imp!.gcPer90 : null,
      balancePer90: hasImpact ? imp!.balancePer90 : null,
      onOff: imp ? imp.onOffBalancePer90 : null,
      deltaPtsPer90: hasImpact ? imp!.deltaPointsPer90 : null,
      base: b,
    };
  });
}

export function formatPerformanceCellValue(row: EnrichedPlayerPerformanceRow, key: PerformanceColumnKey): string {
  switch (key) {
    case 'pj': return String(row.pj);
    case 'starts': return String(row.starts);
    case 'subs': return String(row.subs);
    case 'startPct': return `${row.startPct}%`;
    case 'minutes': return `${row.minutes}'`;
    case 'minPerMatch': return `${row.minPerMatch}'`;
    case 'goals': return String(row.goals);
    case 'assists': return String(row.assists);
    case 'ga': return String(row.ga);
    case 'minPerGoal': return row.minPerGoal !== null ? `${row.minPerGoal}'` : '—';
    case 'gaPer90': return row.gaPer90.toFixed(2);
    case 'cleanSheets': return String(row.cleanSheets);
    case 'yellows': return String(row.yellows);
    case 'reds': return String(row.reds);
    case 'yellowCycle':
      return row.disciplineStatus === 'sancionado'
        ? `${row.cycleYellows}/${row.cycleLimit} (Sanc.)`
        : row.disciplineStatus === 'apercibido'
          ? `${row.cycleYellows}/${row.cycleLimit} (Aper.)`
          : `${row.cycleYellows}/${row.cycleLimit}`;
    case 'rating': return row.rating > 0 ? row.rating.toFixed(1) : '—';
    case 'trainingAttendance': return `${row.trainingAttendance}%`;
    case 'gfPer90': return row.gfPer90 !== null ? row.gfPer90.toFixed(2) : '—';
    case 'gcPer90': return row.gcPer90 !== null ? row.gcPer90.toFixed(2) : '—';
    case 'balancePer90': return row.balancePer90 !== null ? `${row.balancePer90 > 0 ? '+' : ''}${row.balancePer90.toFixed(2)}` : '—';
    case 'onOff': return row.onOff !== null ? `${row.onOff > 0 ? '+' : ''}${row.onOff.toFixed(2)}` : '—';
    case 'deltaPtsPer90': return row.deltaPtsPer90 !== null ? `${row.deltaPtsPer90 > 0 ? '+' : ''}${row.deltaPtsPer90.toFixed(2)}` : '—';
  }
}
