import type { FedStandingRow, MatchEvent, MatchRecord, Player } from '../../../types';
import { findStandingForClub } from '../../../services/rfafConnectorService';

export type ImpactMatchTypeFilter = 'all' | 'Liga' | 'Copa' | 'Amistoso';
export type ImpactVenueFilter = 'all' | 'home' | 'away';
export type ImpactOpponentTierFilter = 'all' | 'top5' | 'bottom';
export type ImpactRoleSplit = 'all' | 'starter' | 'sub';
export type ImpactPositionGroup =
  | 'Porteros'
  | 'Centrales'
  | 'Laterales'
  | 'Mediocentros'
  | 'Extremos'
  | 'Delanteros';
export type PairLineCategory = 'defensas' | 'medios' | 'ataque' | 'mixta';

export const IMPACT_POSITION_ORDER: ImpactPositionGroup[] = [
  'Porteros',
  'Centrales',
  'Laterales',
  'Mediocentros',
  'Extremos',
  'Delanteros',
];

export interface ImpactFilters {
  matchType: ImpactMatchTypeFilter;
  venue: ImpactVenueFilter;
  opponentTier: ImpactOpponentTierFilter;
  minMinutes: number;
}

export interface PlayerSplitImpact {
  minutes: number;
  matchesWithMinutes: number;
  gf: number;
  gc: number;
  balance: number;
  deltaPoints: number;
  gfPer90: number;
  gcPer90: number;
  balancePer90: number;
  deltaPointsPer90: number;
  offMinutes: number;
  offGfPer90: number | null;
  offGcPer90: number | null;
  offBalancePer90: number | null;
  onOffBalancePer90: number | null;
  onOffGfPer90: number | null;
  onOffGcPer90: number | null;
  ownGoals: number;
  ownAssists: number;
  gaPer90: number;
  goalInvolvementPct: number;
}

export interface PlayerOnPitchImpact {
  playerId: string;
  number: number;
  name: string;
  position: string;
  positionBucket: ImpactPositionGroup;
  isActive: boolean;
  all: PlayerSplitImpact;
  starter: PlayerSplitImpact;
  sub: PlayerSplitImpact;
}

export interface ImpactHighlights {
  differentialFactor: PlayerOnPitchImpact | null;
  defensiveRock: PlayerOnPitchImpact | null;
  bestSuperSub: PlayerOnPitchImpact | null;
}

export type ImpactRankingMetricKey =
  | 'balancePer90'
  | 'onOffBalancePer90'
  | 'gfPer90'
  | 'gcPer90'
  | 'deltaPointsPer90';

export interface RankingEntry {
  playerId: string;
  number: number;
  name: string;
  position: string;
  minutes: number;
  value: number;
  secondaryLabel?: string;
}

export interface MetricTopBottomRanking {
  metricKey: ImpactRankingMetricKey;
  label: string;
  lowerIsBetter?: boolean;
  best: RankingEntry[];
  worst: RankingEntry[];
}

export interface PositionBucketSummary {
  group: ImpactPositionGroup;
  players: PlayerOnPitchImpact[];
}

export interface PairChemistryItem {
  pairKey: string;
  playerAId: string;
  playerANumber: number;
  playerAName: string;
  playerAPosition: string;
  playerBId: string;
  playerBNumber: number;
  playerBName: string;
  playerBPosition: string;
  lineCategory: PairLineCategory;
  sharedMinutes: number;
  matchesTogether: number;
  gf: number;
  gc: number;
  balance: number;
  deltaPoints: number;
  gfPer90: number;
  gcPer90: number;
  balancePer90: number;
  deltaPointsPer90: number;
}

export interface PitchStint {
  playerId: string;
  role: 'starter' | 'sub';
  startMin: number;
  endMin: number;
  startOrder: number;
  endOrder: number;
  gf: number;
  gc: number;
  entryPoints: number;
  exitPoints: number;
  deltaPoints: number;
}

export interface MatchTimelineGoal {
  order: number;
  minute: number;
  side: 'for' | 'against';
  pointsAfter: number;
}

export interface MatchTimelineComputed {
  matchId: string;
  durationMin: number;
  teamGF: number;
  teamGC: number;
  finalPoints: number;
  stints: PitchStint[];
  goals: MatchTimelineGoal[];
  pointsBeforeOrder: Map<number, number>;
  ownGoalsByPlayer: Map<string, { starter: number; sub: number }>;
  ownAssistsByPlayer: Map<string, { starter: number; sub: number }>;
}

export interface OnPitchImpactReport {
  totalCandidateMatches: number;
  validMatchesCount: number;
  excludedMatchesCount: number;
  totalTeamMinutes: number;
  totalTeamGF: number;
  totalTeamGC: number;
  teamAvgGfPer90: number;
  teamAvgGcPer90: number;
  teamAvgBalancePer90: number;
  teamAvgDeltaPointsPer90: number;
  players: PlayerOnPitchImpact[];
  highlights: ImpactHighlights;
  rankings: MetricTopBottomRanking[];
  byPosition: PositionBucketSummary[];
  pairs: PairChemistryItem[];
}

const normId = (v: unknown): string => (v === undefined || v === null ? '' : String(v).trim());
const normName = (v: unknown): string =>
  normId(v).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

function pointsForScore(gf: number, gc: number): number {
  if (gf > gc) return 3;
  if (gf === gc) return 1;
  return 0;
}

export function classifyPositionBucket(player: Pick<Player, 'position' | 'positionGroup'>): ImpactPositionGroup {
  const pos = (player.position || '').trim().toUpperCase();
  if (pos === 'POR' || pos === 'PT' || pos.includes('PORTER')) return 'Porteros';
  if (pos === 'DFC' || pos === 'DF' || pos.includes('CENTRAL')) return 'Centrales';
  if (pos === 'LD' || pos === 'LI' || pos === 'CAD' || pos === 'CAI' || pos === 'LAT' || pos === 'CAR' || pos.includes('LATERAL') || pos.includes('CARRIL')) {
    return 'Laterales';
  }
  if (pos === 'ED' || pos === 'EI' || pos === 'EX' || pos.includes('EXTREM')) return 'Extremos';
  if (pos === 'DC' || pos === 'SD' || pos === 'MP' || pos === 'DEL' || pos.includes('DELANT') || pos.includes('PUNTA')) {
    return 'Delanteros';
  }
  if (pos === 'MCD' || pos === 'MC' || pos === 'MCO' || pos === 'MD' || pos === 'MI' || pos === 'INT' || pos.includes('MEDIO') || pos.includes('PIVOTE')) {
    return 'Mediocentros';
  }

  switch (player.positionGroup) {
    case 'Porteros':
      return 'Porteros';
    case 'Defensas':
      return 'Centrales';
    case 'Medios':
      return 'Mediocentros';
    case 'Delanteros':
      return 'Delanteros';
    default:
      return 'Mediocentros';
  }
}

function macroLineForBucket(bucket: ImpactPositionGroup): 'defensas' | 'medios' | 'ataque' {
  if (bucket === 'Porteros' || bucket === 'Centrales' || bucket === 'Laterales') return 'defensas';
  if (bucket === 'Mediocentros') return 'medios';
  return 'ataque';
}

function classifyPairLine(a: ImpactPositionGroup, b: ImpactPositionGroup): PairLineCategory {
  const la = macroLineForBucket(a);
  const lb = macroLineForBucket(b);
  return la === lb ? la : 'mixta';
}

function buildPlayerResolver(roster: Player[], match: MatchRecord): (rawId: unknown) => string | null {
  const byId = new Map<string, string>();
  const byNumName = new Map<string, string>();
  const byName = new Map<string, string>();

  for (const p of roster) {
    const id = normId(p.id);
    if (!id) continue;
    byId.set(id, id);
    byNumName.set(`${normId(p.number)}|${normName(p.name)}`, id);
    byName.set(normName(p.name), id);
  }

  const snapshot = new Map<string, Player>();
  for (const p of [...(match.squad || []), ...(match.bench || [])].filter(Boolean)) {
    snapshot.set(normId(p.id), p);
  }

  return (rawId: unknown): string | null => {
    const id = normId(rawId);
    if (!id || id === 'rival' || id === 'rival_own_goal' || id === 'own_goal_contra' || id === 'team' || id === 'system') {
      return null;
    }
    if (byId.has(id)) return id;
    const snap = snapshot.get(id);
    if (snap) {
      const k = `${normId(snap.number)}|${normName(snap.name)}`;
      if (byNumName.has(k)) return byNumName.get(k)!;
      const n = normName(snap.name);
      if (n && byName.has(n)) return byName.get(n)!;
    }
    return null;
  };
}

function resolveExpectedScore(match: MatchRecord): { expectedGF: number; expectedGC: number } {
  if (typeof match.myScore === 'number' && typeof match.rivalScore === 'number') {
    return { expectedGF: Math.max(0, match.myScore), expectedGC: Math.max(0, match.rivalScore) };
  }
  const home = Math.max(0, Number(match.score?.home ?? 0));
  const away = Math.max(0, Number(match.score?.away ?? 0));
  if (match.condition === 'Visitante') {
    return { expectedGF: away, expectedGC: home };
  }
  return { expectedGF: home, expectedGC: away };
}

function classifyGoalEvent(ev: MatchEvent): 'for' | 'against' | null {
  if (ev.type === 'own_goal' || ev.isOwnGoal) {
    const isFavor =
      ev.ownGoalSide === 'favor' ||
      (!ev.ownGoalSide && (ev.playerId === 'rival' || ev.playerId === 'rival_own_goal'));
    return isFavor ? 'for' : 'against';
  }
  if (ev.type === 'goal') {
    return ev.playerId === 'rival' ? 'against' : 'for';
  }
  return null;
}

function detectEventOrderDescending(events: MatchEvent[]): boolean {
  let descPairs = 0;
  let ascPairs = 0;
  let prevTime: number | null = null;
  for (const ev of events) {
    const t = Number(ev?.time);
    if (!Number.isFinite(t)) continue;
    if (prevTime !== null) {
      if (prevTime > t) descPairs += 1;
      else if (prevTime < t) ascPairs += 1;
    }
    prevTime = t;
  }
  if (descPairs !== ascPairs) return descPairs > ascPairs;
  // LiveMatch y ManualMatchEntry guardan eventos en orden descendente por defecto
  return true;
}

function matchPassesContextFilters(
  match: MatchRecord,
  filters: ImpactFilters,
  standings?: FedStandingRow[]
): boolean {
  if (filters.matchType !== 'all') {
    const mType = match.matchType || 'Liga';
    if (filters.matchType === 'Liga' && mType !== 'Liga') return false;
    if (filters.matchType === 'Copa' && mType !== 'Copa' && mType !== 'Torneo') return false;
    if (filters.matchType === 'Amistoso' && mType !== 'Amistoso') return false;
  }

  if (filters.venue !== 'all') {
    const isAway = match.condition === 'Visitante';
    if (filters.venue === 'home' && isAway) return false;
    if (filters.venue === 'away' && !isAway) return false;
  }

  if (filters.opponentTier !== 'all' && standings && standings.length > 0) {
    const row = findStandingForClub(standings, match.opponent);
    if (!row) return false;
    const totalTeams = standings.length;
    if (filters.opponentTier === 'top5') {
      if (row.posicion > 5) return false;
    } else if (filters.opponentTier === 'bottom') {
      const bottomCutoff = totalTeams - Math.min(5, Math.max(1, Math.floor(totalTeams / 2)));
      if (row.posicion <= bottomCutoff) return false;
    }
  }

  return true;
}

/**
 * Reconstruye la cronología exacta de tramos en campo y goles de un partido.
 * Devuelve `null` si el partido no dispone de cronología válida de goles/cambios.
 */
export function buildMatchTimeline(
  match: MatchRecord,
  roster: Player[],
  teamModality: 'F7' | 'F11' = 'F11'
): MatchTimelineComputed | null {
  const resolve = buildPlayerResolver(roster, match);
  const rawEvents = Array.isArray(match.events) ? match.events.filter(Boolean) : [];
  const { expectedGF, expectedGC } = resolveExpectedScore(match);

  const isDesc = detectEventOrderDescending(rawEvents);
  const len = rawEvents.length;

  interface IndexedEvent {
    ev: MatchEvent;
    timeSec: number;
    minute: number;
    chronoOrder: number;
    goalSide: 'for' | 'against' | null;
  }

  const timedEvents: IndexedEvent[] = [];
  let eventGF = 0;
  let eventGC = 0;
  let maxEventMin = 0;

  for (let i = 0; i < len; i++) {
    const ev = rawEvents[i];
    const goalSide = classifyGoalEvent(ev);
    const isRelevant = goalSide !== null || ev.type === 'sub' || ev.type === 'assist';
    if (!isRelevant) continue;

    const rawTime = Number(ev.time);
    if ((goalSide !== null || ev.type === 'sub') && (!Number.isFinite(rawTime) || rawTime < 0)) {
      return null;
    }
    const timeSec = Number.isFinite(rawTime) && rawTime >= 0 ? rawTime : 0;
    const minute = timeSec / 60;
    if (minute > maxEventMin) maxEventMin = minute;

    if (goalSide === 'for') eventGF += 1;
    else if (goalSide === 'against') eventGC += 1;

    timedEvents.push({
      ev,
      timeSec,
      minute,
      chronoOrder: isDesc ? len - 1 - i : i,
      goalSide,
    });
  }

  // Excluir partidos manuales antiguos sin eventos cronológicos que cuadren con el marcador
  if (eventGF !== expectedGF || eventGC !== expectedGC) {
    return null;
  }

  timedEvents.sort((a, b) => a.timeSec - b.timeSec || a.chronoOrder - b.chronoOrder);

  // Determinar titulares reales (soporta F11, F7 con reingresos y guardados legacy con onField)
  const firstSubRole = new Map<string, 'out' | 'in'>();
  const subEventsChrono = timedEvents.filter(x => x.ev.type === 'sub');
  for (const item of subEventsChrono) {
    const outId = resolve(item.ev.playerId);
    const inId = resolve(item.ev.playerInId);
    if (outId && !firstSubRole.has(outId)) firstSubRole.set(outId, 'out');
    if (inId && !firstSubRole.has(inId)) firstSubRole.set(inId, 'in');
  }

  const starters = new Set<string>();
  for (const p of (match.squad || []).filter(Boolean)) {
    const pid = resolve(p.id);
    if (!pid) continue;
    if (firstSubRole.get(pid) !== 'in') {
      starters.add(pid);
    }
  }
  for (const [pid, firstRole] of firstSubRole.entries()) {
    if (firstRole === 'out') starters.add(pid);
  }

  if (starters.size === 0) {
    return null;
  }

  // Si en playerMinutes figuran suplentes con minutos jugados pero no existe ningún evento 'sub' para ellos, falta la cronología
  if (match.playerMinutes && Object.keys(match.playerMinutes).length > 0) {
    for (const [rawId, mins] of Object.entries(match.playerMinutes)) {
      if (Number(mins) <= 0) continue;
      const pid = resolve(rawId);
      if (!pid) continue;
      if (!starters.has(pid) && !firstSubRole.has(pid)) {
        return null;
      }
    }
  }

  const rawDur = Number(match.duration);
  const fallbackDur = teamModality === 'F7' ? 60 : 90;
  const recordedDurMin =
    Number.isFinite(rawDur) && rawDur > 0 ? (rawDur > 180 ? rawDur / 60 : rawDur) : fallbackDur;
  const durationMin = Math.max(recordedDurMin, maxEventMin);
  if (durationMin <= 0) return null;

  interface OpenStint {
    playerId: string;
    role: 'starter' | 'sub';
    startMin: number;
    startOrder: number;
    gf: number;
    gc: number;
    entryPoints: number;
  }

  const activeStints = new Map<string, OpenStint>();
  const closedStints: PitchStint[] = [];
  const goals: MatchTimelineGoal[] = [];
  const pointsBeforeOrder = new Map<number, number>();
  const ownGoalsByPlayer = new Map<string, { starter: number; sub: number }>();
  const ownAssistsByPlayer = new Map<string, { starter: number; sub: number }>();

  const bumpMap = (map: Map<string, { starter: number; sub: number }>, pid: string, role: 'starter' | 'sub') => {
    const entry = map.get(pid) || { starter: 0, sub: 0 };
    entry[role] += 1;
    map.set(pid, entry);
  };

  let curGF = 0;
  let curGC = 0;
  pointsBeforeOrder.set(-1, pointsForScore(0, 0));

  for (const pid of starters) {
    activeStints.set(pid, {
      playerId: pid,
      role: 'starter',
      startMin: 0,
      startOrder: -1,
      gf: 0,
      gc: 0,
      entryPoints: 1,
    });
  }

  for (let order = 0; order < timedEvents.length; order++) {
    const item = timedEvents[order];
    const ptsNow = pointsForScore(curGF, curGC);
    pointsBeforeOrder.set(order, ptsNow);

    if (item.goalSide !== null) {
      for (const stint of activeStints.values()) {
        if (item.goalSide === 'for') stint.gf += 1;
        else stint.gc += 1;
      }
      if (item.goalSide === 'for') curGF += 1;
      else curGC += 1;

      goals.push({
        order,
        minute: item.minute,
        side: item.goalSide,
        pointsAfter: pointsForScore(curGF, curGC),
      });

      if (item.ev.type === 'goal' && !item.ev.isOwnGoal && item.goalSide === 'for') {
        const scorerId = resolve(item.ev.playerId);
        if (scorerId) {
          const role = starters.has(scorerId) ? 'starter' : 'sub';
          bumpMap(ownGoalsByPlayer, scorerId, role);
        }
        const assistId = resolve(item.ev.assistId);
        if (assistId) {
          const role = starters.has(assistId) ? 'starter' : 'sub';
          bumpMap(ownAssistsByPlayer, assistId, role);
        }
      }
    } else if (item.ev.type === 'assist') {
      const assistId = resolve(item.ev.playerId);
      if (assistId) {
        const role = starters.has(assistId) ? 'starter' : 'sub';
        bumpMap(ownAssistsByPlayer, assistId, role);
      }
    } else if (item.ev.type === 'sub') {
      const outId = resolve(item.ev.playerId);
      const inId = resolve(item.ev.playerInId);
      const minute = Math.min(durationMin, Math.max(0, item.minute));

      if (outId && activeStints.has(outId)) {
        const open = activeStints.get(outId)!;
        closedStints.push({
          ...open,
          endMin: Math.max(open.startMin, minute),
          endOrder: order,
          exitPoints: ptsNow,
          deltaPoints: ptsNow - open.entryPoints,
        });
        activeStints.delete(outId);
      }

      if (inId && !activeStints.has(inId)) {
        activeStints.set(inId, {
          playerId: inId,
          role: starters.has(inId) ? 'starter' : 'sub',
          startMin: minute,
          startOrder: order,
          gf: 0,
          gc: 0,
          entryPoints: ptsNow,
        });
      }
    }
  }

  const finalPoints = pointsForScore(curGF, curGC);
  const endOrder = timedEvents.length;
  pointsBeforeOrder.set(endOrder, finalPoints);

  for (const open of activeStints.values()) {
    closedStints.push({
      ...open,
      endMin: Math.max(open.startMin, durationMin),
      endOrder,
      exitPoints: finalPoints,
      deltaPoints: finalPoints - open.entryPoints,
    });
  }

  return {
    matchId: match.id,
    durationMin,
    teamGF: curGF,
    teamGC: curGC,
    finalPoints,
    stints: closedStints,
    goals,
    pointsBeforeOrder,
    ownGoalsByPlayer,
    ownAssistsByPlayer,
  };
}

function finalizeSplitImpact(acc: {
  minutes: number;
  matchesSet: Set<string>;
  gf: number;
  gc: number;
  deltaPoints: number;
  ownGoals: number;
  ownAssists: number;
}, teamTotals: { minutes: number; gf: number; gc: number }): PlayerSplitImpact {
  const minutes = acc.minutes;
  const balance = acc.gf - acc.gc;
  const gfPer90 = minutes > 0 ? (acc.gf * 90) / minutes : 0;
  const gcPer90 = minutes > 0 ? (acc.gc * 90) / minutes : 0;
  const balancePer90 = gfPer90 - gcPer90;
  const deltaPointsPer90 = minutes > 0 ? (acc.deltaPoints * 90) / minutes : 0;

  const offMinutes = Math.max(0, teamTotals.minutes - minutes);
  const offGF = Math.max(0, teamTotals.gf - acc.gf);
  const offGC = Math.max(0, teamTotals.gc - acc.gc);

  let offGfPer90: number | null = null;
  let offGcPer90: number | null = null;
  let offBalancePer90: number | null = null;
  let onOffBalancePer90: number | null = null;
  let onOffGfPer90: number | null = null;
  let onOffGcPer90: number | null = null;

  if (minutes > 0 && offMinutes >= 30) {
    offGfPer90 = (offGF * 90) / offMinutes;
    offGcPer90 = (offGC * 90) / offMinutes;
    offBalancePer90 = offGfPer90 - offGcPer90;
    onOffBalancePer90 = balancePer90 - offBalancePer90;
    onOffGfPer90 = gfPer90 - offGfPer90;
    onOffGcPer90 = gcPer90 - offGcPer90;
  }

  const ga = acc.ownGoals + acc.ownAssists;
  const gaPer90 = minutes > 0 ? (ga * 90) / minutes : 0;
  const goalInvolvementPct = acc.gf > 0 ? Math.min(100, (ga / acc.gf) * 100) : 0;

  return {
    minutes,
    matchesWithMinutes: acc.matchesSet.size,
    gf: acc.gf,
    gc: acc.gc,
    balance,
    deltaPoints: acc.deltaPoints,
    gfPer90,
    gcPer90,
    balancePer90,
    deltaPointsPer90,
    offMinutes,
    offGfPer90,
    offGcPer90,
    offBalancePer90,
    onOffBalancePer90,
    onOffGfPer90,
    onOffGcPer90,
    ownGoals: acc.ownGoals,
    ownAssists: acc.ownAssists,
    gaPer90,
    goalInvolvementPct,
  };
}

/**
 * Calcula la química de parejas / sociedades cruzando intersecciones exactas de intervalos
 * [max(startA, startB), min(endA, endB)] y los goles / Δ pts ocurridos durante ese solapamiento.
 */
export function computePairChemistry(params: {
  players: Player[];
  timelines: MatchTimelineComputed[];
  minSharedMinutes?: number;
  allowedPlayerIds?: Set<string>;
}): PairChemistryItem[] {
  const minShared = params.minSharedMinutes ?? 0;
  const playerMap = new Map<string, { player: Player; bucket: ImpactPositionGroup }>();
  for (const p of (params.players || []).filter(Boolean)) {
    const pid = normId(p.id);
    if (!pid) continue;
    if (params.allowedPlayerIds && !params.allowedPlayerIds.has(pid)) continue;
    playerMap.set(pid, { player: p, bucket: classifyPositionBucket(p) });
  }

  interface PairAcc {
    aId: string;
    bId: string;
    sharedMinutes: number;
    matchesSet: Set<string>;
    gf: number;
    gc: number;
    deltaPoints: number;
  }

  const accMap = new Map<string, PairAcc>();

  for (const tl of params.timelines) {
    const stintsByPlayer = new Map<string, PitchStint[]>();
    for (const s of tl.stints) {
      if (!playerMap.has(s.playerId)) continue;
      const arr = stintsByPlayer.get(s.playerId) || [];
      arr.push(s);
      stintsByPlayer.set(s.playerId, arr);
    }

    const activeIds = Array.from(stintsByPlayer.keys()).sort();
    for (let i = 0; i < activeIds.length; i++) {
      const aId = activeIds[i];
      const stintsA = stintsByPlayer.get(aId)!;
      for (let j = i + 1; j < activeIds.length; j++) {
        const bId = activeIds[j];
        const stintsB = stintsByPlayer.get(bId)!;
        const pairKey = `${aId}__${bId}`;

        for (const sA of stintsA) {
          for (const sB of stintsB) {
            const startOrder = Math.max(sA.startOrder, sB.startOrder);
            const endOrder = Math.min(sA.endOrder, sB.endOrder);
            const startMin = Math.max(sA.startMin, sB.startMin);
            const endMin = Math.min(sA.endMin, sB.endMin);

            if (endOrder <= startOrder && endMin <= startMin) continue;
            if (endMin < startMin) continue;

            const overlapMins = Math.max(0, endMin - startMin);
            if (overlapMins === 0 && endOrder <= startOrder) continue;

            let gf = 0;
            let gc = 0;
            for (const g of tl.goals) {
              if (g.order > startOrder && g.order < endOrder) {
                if (g.side === 'for') gf += 1;
                else gc += 1;
              }
            }

            const entryPts = tl.pointsBeforeOrder.get(startOrder) ?? 1;
            const exitPts = tl.pointsBeforeOrder.get(endOrder) ?? tl.finalPoints;
            const deltaPts = exitPts - entryPts;

            let pair = accMap.get(pairKey);
            if (!pair) {
              pair = {
                aId,
                bId,
                sharedMinutes: 0,
                matchesSet: new Set<string>(),
                gf: 0,
                gc: 0,
                deltaPoints: 0,
              };
              accMap.set(pairKey, pair);
            }
            pair.sharedMinutes += overlapMins;
            if (overlapMins > 0) pair.matchesSet.add(tl.matchId);
            pair.gf += gf;
            pair.gc += gc;
            pair.deltaPoints += deltaPts;
          }
        }
      }
    }
  }

  const items: PairChemistryItem[] = [];
  for (const [pairKey, acc] of accMap.entries()) {
    if (acc.sharedMinutes <= 0 || acc.sharedMinutes < minShared) continue;
    const metaA = playerMap.get(acc.aId);
    const metaB = playerMap.get(acc.bId);
    if (!metaA || !metaB) continue;

    const gfPer90 = (acc.gf * 90) / acc.sharedMinutes;
    const gcPer90 = (acc.gc * 90) / acc.sharedMinutes;
    const balancePer90 = gfPer90 - gcPer90;
    const deltaPointsPer90 = (acc.deltaPoints * 90) / acc.sharedMinutes;

    items.push({
      pairKey,
      playerAId: acc.aId,
      playerANumber: Number(metaA.player.number || 0),
      playerAName: metaA.player.name || 'Jugador',
      playerAPosition: metaA.player.position || metaA.bucket,
      playerBId: acc.bId,
      playerBNumber: Number(metaB.player.number || 0),
      playerBName: metaB.player.name || 'Jugador',
      playerBPosition: metaB.player.position || metaB.bucket,
      lineCategory: classifyPairLine(metaA.bucket, metaB.bucket),
      sharedMinutes: acc.sharedMinutes,
      matchesTogether: acc.matchesSet.size,
      gf: acc.gf,
      gc: acc.gc,
      balance: acc.gf - acc.gc,
      deltaPoints: acc.deltaPoints,
      gfPer90,
      gcPer90,
      balancePer90,
      deltaPointsPer90,
    });
  }

  items.sort(
    (a, b) =>
      b.balancePer90 - a.balancePer90 ||
      b.deltaPointsPer90 - a.deltaPointsPer90 ||
      b.sharedMinutes - a.sharedMinutes
  );

  return items;
}

function buildRanking(
  qualified: PlayerOnPitchImpact[],
  metricKey: ImpactRankingMetricKey,
  label: string,
  lowerIsBetter = false
): MetricTopBottomRanking {
  const valid = qualified.filter(p => {
    const val = p.all[metricKey];
    return typeof val === 'number' && Number.isFinite(val);
  });

  const sortedBest = [...valid].sort((a, b) => {
    const va = Number(a.all[metricKey]);
    const vb = Number(b.all[metricKey]);
    if (va !== vb) return lowerIsBetter ? va - vb : vb - va;
    return b.all.minutes - a.all.minutes;
  });

  const bestCount = Math.min(5, sortedBest.length);
  const best = sortedBest.slice(0, bestCount).map<RankingEntry>(p => ({
    playerId: p.playerId,
    number: p.number,
    name: p.name,
    position: p.position,
    minutes: p.all.minutes,
    value: Number(p.all[metricKey]),
  }));

  const bestIds = new Set(best.map(x => x.playerId));
  const remainingWorst = [...sortedBest]
    .reverse()
    .filter(p => (sortedBest.length > 5 ? !bestIds.has(p.playerId) : true))
    .slice(0, sortedBest.length > 5 ? Math.min(5, sortedBest.length - bestCount) : Math.floor(sortedBest.length / 2))
    .map<RankingEntry>(p => ({
      playerId: p.playerId,
      number: p.number,
      name: p.name,
      position: p.position,
      minutes: p.all.minutes,
      value: Number(p.all[metricKey]),
    }));

  return { metricKey, label, lowerIsBetter, best, worst: remainingWorst };
}

export function computeOnPitchImpact(params: {
  players: Player[];
  matches: MatchRecord[];
  teamId: string;
  teamModality?: 'F7' | 'F11';
  standings?: FedStandingRow[];
  filters: ImpactFilters;
  showOnlyActive?: boolean;
}): OnPitchImpactReport {
  const roster = (params.players || []).filter(Boolean);
  const visibleRoster = params.showOnlyActive ? roster.filter(p => p.isActive !== false) : roster;
  const visibleIds = new Set(visibleRoster.map(p => normId(p.id)));
  const minMinutes = Math.max(0, Number(params.filters.minMinutes) || 0);

  const teamMatches = (params.matches || []).filter(m => {
    if (!m) return false;
    if (m.teamId && normId(m.teamId) !== normId(params.teamId)) return false;
    return matchPassesContextFilters(m, params.filters, params.standings);
  });

  const timelines: MatchTimelineComputed[] = [];
  for (const m of teamMatches) {
    const tl = buildMatchTimeline(m, roster, params.teamModality || 'F11');
    if (tl) timelines.push(tl);
  }

  let totalTeamMinutes = 0;
  let totalTeamGF = 0;
  let totalTeamGC = 0;
  let totalTeamDeltaPoints = 0;

  for (const tl of timelines) {
    totalTeamMinutes += tl.durationMin;
    totalTeamGF += tl.teamGF;
    totalTeamGC += tl.teamGC;
    totalTeamDeltaPoints += tl.finalPoints - 1;
  }

  const teamTotals = { minutes: totalTeamMinutes, gf: totalTeamGF, gc: totalTeamGC };

  const makeEmptyAcc = () => ({
    minutes: 0,
    matchesSet: new Set<string>(),
    gf: 0,
    gc: 0,
    deltaPoints: 0,
    ownGoals: 0,
    ownAssists: 0,
  });

  const perPlayerAcc = new Map<
    string,
    { all: ReturnType<typeof makeEmptyAcc>; starter: ReturnType<typeof makeEmptyAcc>; sub: ReturnType<typeof makeEmptyAcc> }
  >();

  for (const p of visibleRoster) {
    const pid = normId(p.id);
    if (!pid) continue;
    perPlayerAcc.set(pid, { all: makeEmptyAcc(), starter: makeEmptyAcc(), sub: makeEmptyAcc() });
  }

  for (const tl of timelines) {
    for (const stint of tl.stints) {
      const entry = perPlayerAcc.get(stint.playerId);
      if (!entry) continue;
      const mins = Math.max(0, stint.endMin - stint.startMin);
      const targets = [entry.all, stint.role === 'starter' ? entry.starter : entry.sub];
      for (const t of targets) {
        t.minutes += mins;
        if (mins > 0) t.matchesSet.add(tl.matchId);
        t.gf += stint.gf;
        t.gc += stint.gc;
        t.deltaPoints += stint.deltaPoints;
      }
    }

    for (const [pid, counts] of tl.ownGoalsByPlayer.entries()) {
      const entry = perPlayerAcc.get(pid);
      if (!entry) continue;
      entry.all.ownGoals += counts.starter + counts.sub;
      entry.starter.ownGoals += counts.starter;
      entry.sub.ownGoals += counts.sub;
    }

    for (const [pid, counts] of tl.ownAssistsByPlayer.entries()) {
      const entry = perPlayerAcc.get(pid);
      if (!entry) continue;
      entry.all.ownAssists += counts.starter + counts.sub;
      entry.starter.ownAssists += counts.starter;
      entry.sub.ownAssists += counts.sub;
    }
  }

  const players: PlayerOnPitchImpact[] = visibleRoster
    .map(p => {
      const pid = normId(p.id);
      const acc = perPlayerAcc.get(pid) || { all: makeEmptyAcc(), starter: makeEmptyAcc(), sub: makeEmptyAcc() };
      return {
        playerId: pid,
        number: Number(p.number || 0),
        name: p.name || 'Jugador',
        position: p.position || p.positionGroup || 'SIN POS',
        positionBucket: classifyPositionBucket(p),
        isActive: p.isActive !== false,
        all: finalizeSplitImpact(acc.all, teamTotals),
        starter: finalizeSplitImpact(acc.starter, teamTotals),
        sub: finalizeSplitImpact(acc.sub, teamTotals),
      };
    })
    .sort((a, b) => b.all.balancePer90 - a.all.balancePer90 || b.all.minutes - a.all.minutes);

  const qualified = players.filter(p => p.all.minutes >= minMinutes && p.all.minutes > 0);

  const differentialFactor =
    qualified
      .filter(p => p.all.onOffBalancePer90 !== null)
      .sort(
        (a, b) =>
          (b.all.onOffBalancePer90 ?? -999) - (a.all.onOffBalancePer90 ?? -999) ||
          b.all.balancePer90 - a.all.balancePer90 ||
          b.all.minutes - a.all.minutes
      )[0] || null;

  const defensiveRock =
    [...qualified].sort(
      (a, b) =>
        a.all.gcPer90 - b.all.gcPer90 ||
        b.all.balancePer90 - a.all.balancePer90 ||
        b.all.minutes - a.all.minutes
    )[0] || null;

  const bestSuperSub =
    players
      .filter(p => p.sub.minutes >= 45)
      .sort(
        (a, b) =>
          b.sub.balancePer90 - a.sub.balancePer90 ||
          b.sub.deltaPointsPer90 - a.sub.deltaPointsPer90 ||
          b.sub.minutes - a.sub.minutes
      )[0] || null;

  const rankings: MetricTopBottomRanking[] = [
    buildRanking(qualified, 'balancePer90', "Balance / 90'"),
    buildRanking(qualified, 'onOffBalancePer90', 'On / Off (Con vs. Sin)'),
    buildRanking(qualified, 'gfPer90', "GF / 90' (Ataque)"),
    buildRanking(qualified, 'gcPer90', "GC / 90' (Defensa)", true),
    buildRanking(qualified, 'deltaPointsPer90', "Δ pts / 90'"),
  ];

  const byPosition: PositionBucketSummary[] = IMPACT_POSITION_ORDER.map(group => ({
    group,
    players: players
      .filter(p => p.positionBucket === group && p.all.minutes > 0)
      .sort((a, b) => b.all.balancePer90 - a.all.balancePer90 || b.all.minutes - a.all.minutes),
  }));

  const pairs = computePairChemistry({
    players: visibleRoster,
    timelines,
    minSharedMinutes: 0,
    allowedPlayerIds: visibleIds,
  });

  const teamAvgGfPer90 = totalTeamMinutes > 0 ? (totalTeamGF * 90) / totalTeamMinutes : 0;
  const teamAvgGcPer90 = totalTeamMinutes > 0 ? (totalTeamGC * 90) / totalTeamMinutes : 0;

  return {
    totalCandidateMatches: teamMatches.length,
    validMatchesCount: timelines.length,
    excludedMatchesCount: Math.max(0, teamMatches.length - timelines.length),
    totalTeamMinutes,
    totalTeamGF,
    totalTeamGC,
    teamAvgGfPer90,
    teamAvgGcPer90,
    teamAvgBalancePer90: teamAvgGfPer90 - teamAvgGcPer90,
    teamAvgDeltaPointsPer90: totalTeamMinutes > 0 ? (totalTeamDeltaPoints * 90) / totalTeamMinutes : 0,
    players,
    highlights: { differentialFactor, defensiveRock, bestSuperSub },
    rankings,
    byPosition,
    pairs,
  };
}
