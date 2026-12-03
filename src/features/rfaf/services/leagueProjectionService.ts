import { FedStandingRow } from '../../../types';
import { clubsMatch } from '../../../services/rfafConnectorService';

export interface StandingsZoneConfig {
  directPromotion: number;
  playoff: number;
  relegation: number;
}

export const DEFAULT_STANDINGS_ZONES: StandingsZoneConfig = {
  directPromotion: 1,
  playoff: 0,
  relegation: 2,
};

export type StandingResultChar = 'V' | 'E' | 'D';

export interface ZoneMeta {
  key: 'promotion' | 'playoff' | 'relegation' | 'safe';
  label: string;
  bar: string;
  badgeClass: string;
}

export interface ProjectedTeamRow {
  equipo: string;
  isMyTeam: boolean;
  currentRank: number;
  projectedRank: number;
  pj: number;
  remaining: number;
  currentPoints: number;
  seasonPPP: number;
  recent5PPP: number | null;
  effectivePPP: number;
  recent5: StandingResultChar[];
  gfPerGame: number;
  gcPerGame: number;
  goalDiff: number;
  projectedPointsExact: number;
  projectedPoints: number;
}

export interface LeagueProjectionSummary {
  totalMatches: number;
  teamsCount: number;
  rows: ProjectedTeamRow[];
  myTeam: ProjectedTeamRow | null;
  safetyCutoffPoints: number | null;
  safetyTeamName: string | null;
  targetObjectiveLabel: string;
  targetCutoffPoints: number | null;
  neededPointsForTarget: number | null;
  neededPPPForTarget: number | null;
  neededWinsForTarget: number | null;
}

export function normalizeZones(zones?: Partial<StandingsZoneConfig>): StandingsZoneConfig {
  const clamp = (val: unknown, min: number, max: number, fallback: number) => {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(min, Math.min(max, Math.round(n)));
  };
  return {
    directPromotion: clamp(zones?.directPromotion, 0, 4, DEFAULT_STANDINGS_ZONES.directPromotion),
    playoff: clamp(zones?.playoff, 0, 6, DEFAULT_STANDINGS_ZONES.playoff),
    relegation: clamp(zones?.relegation, 0, 6, DEFAULT_STANDINGS_ZONES.relegation),
  };
}

export function getZoneMeta(
  pos: number,
  total: number,
  zonesInput?: Partial<StandingsZoneConfig>,
): ZoneMeta {
  const zones = normalizeZones(zonesInput);
  if (pos >= 1 && zones.directPromotion > 0 && pos <= zones.directPromotion) {
    return {
      key: 'promotion',
      label: 'Ascenso Directo',
      bar: 'bg-emerald-500',
      badgeClass: 'bg-emerald-500/15 text-emerald-700 border-emerald-500/30',
    };
  }
  if (
    zones.playoff > 0 &&
    pos > zones.directPromotion &&
    pos <= zones.directPromotion + zones.playoff
  ) {
    return {
      key: 'playoff',
      label: 'Playoff Ascenso',
      bar: 'bg-sky-500',
      badgeClass: 'bg-sky-500/15 text-sky-700 border-sky-500/30',
    };
  }
  if (total > 0 && zones.relegation > 0 && pos > Math.max(0, total - zones.relegation)) {
    return {
      key: 'relegation',
      label: 'Descenso',
      bar: 'bg-red-500',
      badgeClass: 'bg-red-500/15 text-red-700 border-red-500/30',
    };
  }
  return {
    key: 'safe',
    label: 'Permanencia',
    bar: 'bg-slate-400',
    badgeClass: 'bg-slate-500/10 text-slate-600 border-slate-300',
  };
}

function extractMyRecent5FromPlan(
  seasonPlan: Record<string, any> | undefined,
  teamId?: string,
): StandingResultChar[] {
  if (!seasonPlan) return [];
  const items: Array<{ jornada: number; fecha: string; res: StandingResultChar }> = [];
  const seenJornadas = new Set<number>();

  Object.entries(seasonPlan).forEach(([key, rawDay]) => {
    if (!rawDay || typeof rawDay !== 'object') return;
    const day = rawDay as Record<string, any>;
    const isMatch = day.isMatchDay === true || day.type === 'match';
    if (!isMatch) return;
    if (teamId && day.teamId && day.teamId !== teamId) return;
    if (day.matchDetails?.competition && day.matchDetails.competition !== 'Liga') return;

    const rawResult = typeof day.result === 'string' ? day.result.trim() : '';
    if (!rawResult.includes('-')) return;
    const parts = rawResult.split('-').map((s: string) => parseInt(s.trim(), 10));
    if (Number.isNaN(parts[0]) || Number.isNaN(parts[1])) return;

    const isHome = day.location === 'home' || day.matchDetails?.isHome === true;
    const gf = isHome ? parts[0] : parts[1];
    const ga = isHome ? parts[1] : parts[0];
    const res: StandingResultChar = gf > ga ? 'V' : gf === ga ? 'E' : 'D';

    const jornada = Number(day.rfafJornada || day.matchDetails?.jornada || 0);
    if (jornada > 0 && seenJornadas.has(jornada)) return;
    if (jornada > 0) seenJornadas.add(jornada);

    const fecha = day.dateString || (key.includes('_') ? key.split('_').pop() || key : key);
    items.push({ jornada, fecha, res });
  });

  items.sort((a, b) => a.jornada - b.jornada || a.fecha.localeCompare(b.fecha));
  return items.slice(-5).map(i => i.res);
}

function pointsFromResults(results: StandingResultChar[]): number {
  return results.reduce((sum, r) => sum + (r === 'V' ? 3 : r === 'E' ? 1 : 0), 0);
}

export function computeLeagueProjection(params: {
  standings: FedStandingRow[];
  myClubName: string;
  zones?: Partial<StandingsZoneConfig>;
  seasonPlan?: Record<string, any>;
  teamId?: string;
}): LeagueProjectionSummary {
  const { standings, myClubName, seasonPlan, teamId } = params;
  const zones = normalizeZones(params.zones);
  const maxPlayed = standings.reduce((m, r) => Math.max(m, r.pj || 0), 0);
  const totalMatches = standings.length > 1 ? Math.max((standings.length - 1) * 2, maxPlayed) : 30;
  const fallbackMyRecent5 = extractMyRecent5FromPlan(seasonPlan, teamId);

  const rawRows: ProjectedTeamRow[] = standings.map(row => {
    const isMyTeam = Boolean(myClubName && clubsMatch(row.equipo, myClubName));
    const pj = Math.max(0, row.pj || 0);
    const remaining = Math.max(0, totalMatches - pj);
    const seasonPPP = pj > 0 ? row.puntos / pj : 0;

    let recent5: StandingResultChar[] = [];
    if (Array.isArray(row.ultimos5) && row.ultimos5.length > 0) {
      recent5 = row.ultimos5.slice(-5);
    } else if (isMyTeam && fallbackMyRecent5.length > 0) {
      recent5 = fallbackMyRecent5;
    }

    const recent5PPP = recent5.length >= 3 ? pointsFromResults(recent5) / recent5.length : null;
    const effectivePPP =
      pj >= 5 && recent5PPP !== null ? seasonPPP * 0.7 + recent5PPP * 0.3 : seasonPPP;

    const projectedPointsExact = row.puntos + effectivePPP * remaining;
    const goalDiff = (row.gf || 0) - (row.gc || 0);

    return {
      equipo: row.equipo,
      isMyTeam,
      currentRank: row.posicion,
      projectedRank: row.posicion,
      pj,
      remaining,
      currentPoints: row.puntos,
      seasonPPP,
      recent5PPP,
      effectivePPP,
      recent5,
      gfPerGame: pj > 0 ? row.gf / pj : 0,
      gcPerGame: pj > 0 ? row.gc / pj : 0,
      goalDiff,
      projectedPointsExact,
      projectedPoints: Math.round(projectedPointsExact),
    };
  });

  const sorted = [...rawRows].sort((a, b) => {
    if (Math.abs(b.projectedPointsExact - a.projectedPointsExact) > 0.001) {
      return b.projectedPointsExact - a.projectedPointsExact;
    }
    if (b.goalDiff !== a.goalDiff) return b.goalDiff - a.goalDiff;
    return b.currentPoints - a.currentPoints;
  });

  const rows = sorted.map((row, idx) => ({ ...row, projectedRank: idx + 1 }));
  const myTeam = rows.find(r => r.isMyTeam) || null;

  let safetyCutoffPoints: number | null = null;
  let safetyTeamName: string | null = null;
  if (zones.relegation > 0 && rows.length > zones.relegation) {
    const firstRelegated = rows[rows.length - zones.relegation];
    safetyCutoffPoints = firstRelegated.projectedPoints + 1;
    safetyTeamName = firstRelegated.equipo;
  }

  let targetObjectiveLabel = 'Objetivo Ascenso / Playoff';
  let targetCutoffPoints: number | null = null;
  const objectiveSpots = zones.directPromotion + zones.playoff;

  if (objectiveSpots > 0 && rows.length >= objectiveSpots) {
    if (zones.directPromotion > 0 && zones.playoff === 0) {
      targetObjectiveLabel = 'Corte Ascenso Directo';
      targetCutoffPoints = rows[zones.directPromotion - 1].projectedPoints;
    } else if (zones.playoff > 0) {
      targetObjectiveLabel =
        zones.directPromotion > 0 ? 'Corte Playoff Ascenso' : 'Corte Zona Playoff';
      targetCutoffPoints = rows[objectiveSpots - 1].projectedPoints;
    }
  } else if (safetyCutoffPoints !== null) {
    targetObjectiveLabel = 'Corte Permanencia';
    targetCutoffPoints = safetyCutoffPoints;
  }

  let neededPointsForTarget: number | null = null;
  let neededPPPForTarget: number | null = null;
  let neededWinsForTarget: number | null = null;
  const effectiveTarget = targetCutoffPoints ?? safetyCutoffPoints;

  if (myTeam && effectiveTarget !== null) {
    neededPointsForTarget = Math.max(0, effectiveTarget - myTeam.currentPoints);
    neededPPPForTarget =
      myTeam.remaining > 0 ? neededPointsForTarget / myTeam.remaining : 0;
    neededWinsForTarget = Math.ceil(neededPointsForTarget / 3);
  }

  return {
    totalMatches,
    teamsCount: rows.length,
    rows,
    myTeam,
    safetyCutoffPoints,
    safetyTeamName,
    targetObjectiveLabel,
    targetCutoffPoints,
    neededPointsForTarget,
    neededPPPForTarget,
    neededWinsForTarget,
  };
}
