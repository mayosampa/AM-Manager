import { FedMatchDayItem, FedStandingRow } from '../../../types';
import { clubsMatch } from '../../../services/rfafConnectorService';
import {
  computeClubSequencesFromGroup,
  countTrailingWins,
  extractSeasonPlanMatches,
} from './competitionAnalyticsService';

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
  remainingHome: number;
  remainingAway: number;
  currentPoints: number;
  seasonPPP: number;
  recent5PPP: number | null;
  effectivePPP: number;
  homePPP: number | null;
  awayPPP: number | null;
  homeWinStreak: number;
  sosLabel: 'Favorable' | 'Media' | 'Exigente';
  recent5: StandingResultChar[];
  gfPerGame: number;
  gcPerGame: number;
  goalDiff: number;
  projectedPointsExact: number;
  projectedPoints: number;
  directPromoPct: number;
  playoffPct: number;
  topZonePct: number;
  relegationPct: number;
  safetyPct: number;
}

export interface LeagueProjectionSummary {
  totalMatches: number;
  teamsCount: number;
  usedFullGroupCalendar: boolean;
  simulationRuns: number;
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

const SIMULATION_RUNS = 2000;
const BAYESIAN_PRIOR_GAMES = 4;
const DIXON_COLES_RHO = -0.08;
const MAX_POISSON_GOALS = 7;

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

const clampNum = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function weightedRecent5PointsRatio(seq: StandingResultChar[]): number | null {
  const recent = seq.slice(-5);
  if (recent.length < 3) return null;
  const weights = [0.1, 0.15, 0.2, 0.25, 0.3].slice(5 - recent.length);
  const wSum = weights.reduce((a, b) => a + b, 0);
  const score = recent.reduce((acc, ch, i) => {
    const pts = ch === 'V' ? 3 : ch === 'E' ? 1 : 0;
    return acc + (pts / 3) * weights[i];
  }, 0);
  return score / wSum;
}

function pointsFromResults(results: StandingResultChar[]): number {
  return results.reduce((sum, r) => sum + (r === 'V' ? 3 : r === 'E' ? 1 : 0), 0);
}

function poissonVector(lambda: number): number[] {
  const vec = new Array<number>(MAX_POISSON_GOALS + 1);
  let p = Math.exp(-lambda);
  vec[0] = p;
  for (let k = 1; k <= MAX_POISSON_GOALS; k++) {
    p = (p * lambda) / k;
    vec[k] = p;
  }
  return vec;
}

function dixonColesOutcome(lambdaH: number, lambdaA: number) {
  const px = poissonVector(lambdaH);
  const py = poissonVector(lambdaA);
  let pHomeWin = 0;
  let pDraw = 0;
  let pAwayWin = 0;
  let totalProb = 0;

  for (let x = 0; x <= MAX_POISSON_GOALS; x++) {
    for (let y = 0; y <= MAX_POISSON_GOALS; y++) {
      let tau = 1;
      if (x === 0 && y === 0) tau = 1 - lambdaH * lambdaA * DIXON_COLES_RHO;
      else if (x === 0 && y === 1) tau = 1 + lambdaH * DIXON_COLES_RHO;
      else if (x === 1 && y === 0) tau = 1 + lambdaA * DIXON_COLES_RHO;
      else if (x === 1 && y === 1) tau = 1 - DIXON_COLES_RHO;
      const cell = Math.max(0, px[x] * py[y] * tau);
      totalProb += cell;
      if (x > y) pHomeWin += cell;
      else if (x === y) pDraw += cell;
      else pAwayWin += cell;
    }
  }

  if (totalProb <= 0) return { pHomeWin: 0.4, pDraw: 0.25, pAwayWin: 0.35 };
  return {
    pHomeWin: pHomeWin / totalProb,
    pDraw: pDraw / totalProb,
    pAwayWin: pAwayWin / totalProb,
  };
}

interface TeamModel {
  idx: number;
  row: FedStandingRow;
  isMyTeam: boolean;
  alphaH: number;
  betaH: number;
  alphaA: number;
  betaA: number;
  momH: number;
  momA: number;
  homeWinStreak: number;
  homePPP: number | null;
  awayPPP: number | null;
  recent5: StandingResultChar[];
  recent5PPP: number | null;
}

interface FixtureProb {
  homeIdx: number;
  awayIdx: number;
  pHomeWin: number;
  pDraw: number;
  pAwayWin: number;
  expGdDiff: number;
}

export function computeLeagueProjection(params: {
  standings: FedStandingRow[];
  myClubName: string;
  zones?: Partial<StandingsZoneConfig>;
  seasonPlan?: Record<string, any>;
  groupMatches?: FedMatchDayItem[];
  teamId?: string;
}): LeagueProjectionSummary {
  const { standings, myClubName, seasonPlan, groupMatches = [], teamId } = params;
  const zones = normalizeZones(params.zones);
  const n = standings.length;
  const maxPlayed = standings.reduce((m, r) => Math.max(m, r.pj || 0), 0);
  const totalMatches = n > 1 ? Math.max((n - 1) * 2, maxPlayed) : 30;
  const halfMatches = Math.ceil(totalMatches / 2);

  if (n === 0) {
    return {
      totalMatches,
      teamsCount: 0,
      usedFullGroupCalendar: false,
      simulationRuns: SIMULATION_RUNS,
      rows: [],
      myTeam: null,
      safetyCutoffPoints: null,
      safetyTeamName: null,
      targetObjectiveLabel: 'Objetivo Ascenso / Playoff',
      targetCutoffPoints: null,
      neededPointsForTarget: null,
      neededPPPForTarget: null,
      neededWinsForTarget: null,
    };
  }

  const playedGroup = groupMatches.filter(
    m => m.jugado && typeof m.golesLocal === 'number' && typeof m.golesVisitante === 'number',
  );
  const unplayedGroup = groupMatches.filter(m => !m.jugado);
  const usedFullGroupCalendar = unplayedGroup.length >= n;

  // League goal baselines
  let muH = 1.52;
  let muA = 1.16;
  if (playedGroup.length >= 10) {
    const sumH = playedGroup.reduce((s, m) => s + (m.golesLocal as number), 0);
    const sumA = playedGroup.reduce((s, m) => s + (m.golesVisitante as number), 0);
    muH = clampNum(sumH / playedGroup.length, 0.85, 2.8);
    muA = clampNum(sumA / playedGroup.length, 0.65, 2.4);
  } else {
    const sumGames = standings.reduce((s, r) => s + Math.max(0, r.pj || 0), 0);
    const sumGoals = standings.reduce((s, r) => s + Math.max(0, r.gf || 0), 0);
    const avgPerTeamGame = sumGames > 0 ? sumGoals / sumGames : 1.35;
    muH = clampNum(avgPerTeamGame * 1.13, 0.85, 2.8);
    muA = clampNum(avgPerTeamGame * 0.87, 0.65, 2.4);
  }
  const avgGoalPerGame = (muH + muA) / 2;

  const fallbackMyPlan = extractSeasonPlanMatches(seasonPlan, myClubName, teamId);
  const fallbackMySeq = computeClubSequencesFromGroup(myClubName, fallbackMyPlan);

  const findTeamIdx = (name: string) =>
    standings.findIndex(r => clubsMatch(r.equipo, name));

  // Build home/away team models
  const models: TeamModel[] = standings.map((row, idx) => {
    const isMyTeam = Boolean(myClubName && clubsMatch(row.equipo, myClubName));
    const seqs = playedGroup.length > 0 ? computeClubSequencesFromGroup(row.equipo, playedGroup) : null;

    const recent5 =
      seqs && seqs.overall5.length > 0
        ? seqs.overall5
        : row.ultimos5?.length
        ? row.ultimos5.slice(-5)
        : isMyTeam
        ? fallbackMySeq.overall5
        : [];
    const recent5PPP = recent5.length >= 3 ? pointsFromResults(recent5) / recent5.length : null;

    const homeWinStreak =
      seqs && seqs.home5.length > 0
        ? seqs.homeWinStreak
        : row.homeStreak?.length
        ? countTrailingWins(row.homeStreak)
        : isMyTeam
        ? fallbackMySeq.homeWinStreak
        : 0;

    const homeLossesTail = (() => {
      const hSeq = seqs?.home5?.length ? seqs.home5 : row.homeStreak || [];
      let c = 0;
      for (let i = hSeq.length - 1; i >= 0; i--) {
        if (hSeq[i] === 'D') c++;
        else break;
      }
      return c;
    })();

    const hSplit = row.home;
    const aSplit = row.away;
    const homePPP = hSplit && hSplit.pj > 0 ? (hSplit.pg * 3 + hSplit.pe) / hSplit.pj : null;
    const awayPPP = aSplit && aSplit.pj > 0 ? (aSplit.pg * 3 + aSplit.pe) / aSplit.pj : null;

    let alphaH: number;
    let betaH: number;
    let alphaA: number;
    let betaA: number;

    if (
      hSplit &&
      aSplit &&
      typeof hSplit.gf === 'number' &&
      typeof hSplit.gc === 'number' &&
      typeof aSplit.gf === 'number' &&
      typeof aSplit.gc === 'number'
    ) {
      alphaH = (hSplit.gf + BAYESIAN_PRIOR_GAMES * muH) / ((hSplit.pj + BAYESIAN_PRIOR_GAMES) * muH);
      betaH = (hSplit.gc + BAYESIAN_PRIOR_GAMES * muA) / ((hSplit.pj + BAYESIAN_PRIOR_GAMES) * muA);
      alphaA = (aSplit.gf + BAYESIAN_PRIOR_GAMES * muA) / ((aSplit.pj + BAYESIAN_PRIOR_GAMES) * muA);
      betaA = (aSplit.gc + BAYESIAN_PRIOR_GAMES * muH) / ((aSplit.pj + BAYESIAN_PRIOR_GAMES) * muH);
    } else {
      const baseAttack =
        ((row.gf || 0) + BAYESIAN_PRIOR_GAMES * avgGoalPerGame) /
        (((row.pj || 0) + BAYESIAN_PRIOR_GAMES) * avgGoalPerGame);
      const baseDefense =
        ((row.gc || 0) + BAYESIAN_PRIOR_GAMES * avgGoalPerGame) /
        (((row.pj || 0) + BAYESIAN_PRIOR_GAMES) * avgGoalPerGame);
      const seasonPpp = row.pj > 0 ? row.puntos / row.pj : 1.35;
      const homeRatio = homePPP !== null ? clampNum(0.92 + (homePPP - seasonPpp) * 0.08, 0.85, 1.18) : 1;
      const awayRatio = awayPPP !== null ? clampNum(0.92 + (awayPPP - seasonPpp) * 0.08, 0.85, 1.18) : 1;

      alphaH = baseAttack * homeRatio;
      betaH = baseDefense / homeRatio;
      alphaA = baseAttack * awayRatio;
      betaA = baseDefense / awayRatio;
    }

    const seasonRatio = row.pj > 0 ? row.puntos / (3 * row.pj) : 0.45;
    const recentRatio = weightedRecent5PointsRatio(recent5);
    const formDelta =
      recentRatio !== null ? clampNum((recentRatio - seasonRatio) * 0.14, -0.06, 0.06) : 0;
    const streakBonusH =
      0.025 * Math.min(homeWinStreak, 3) - 0.02 * Math.min(homeLossesTail, 3);

    return {
      idx,
      row,
      isMyTeam,
      alphaH: clampNum(alphaH, 0.45, 2.1),
      betaH: clampNum(betaH, 0.45, 2.1),
      alphaA: clampNum(alphaA, 0.45, 2.1),
      betaA: clampNum(betaA, 0.45, 2.1),
      momH: clampNum(1 + formDelta + streakBonusH, 0.86, 1.16),
      momA: clampNum(1 + formDelta, 0.88, 1.12),
      homeWinStreak,
      homePPP,
      awayPPP,
      recent5,
      recent5PPP,
    };
  });

  // Resolve remaining fixtures
  const fixtures: Array<{ homeIdx: number; awayIdx: number }> = [];
  const remHomeCounts = new Array<number>(n).fill(0);
  const remAwayCounts = new Array<number>(n).fill(0);
  const sosAccum = new Array<number>(n).fill(0);
  const sosCounts = new Array<number>(n).fill(0);

  if (usedFullGroupCalendar) {
    for (const m of unplayedGroup) {
      const hIdx = findTeamIdx(m.local);
      const aIdx = findTeamIdx(m.visitante);
      if (hIdx === -1 || aIdx === -1 || hIdx === aIdx) continue;
      fixtures.push({ homeIdx: hIdx, awayIdx: aIdx });
      remHomeCounts[hIdx] += 1;
      remAwayCounts[aIdx] += 1;

      const hOppPpp = standings[aIdx].pj > 0 ? standings[aIdx].puntos / standings[aIdx].pj : 1.35;
      const aOppPpp = standings[hIdx].pj > 0 ? standings[hIdx].puntos / standings[hIdx].pj : 1.35;
      sosAccum[hIdx] += hOppPpp - 0.18;
      sosCounts[hIdx] += 1;
      sosAccum[aIdx] += aOppPpp + 0.22;
      sosCounts[aIdx] += 1;
    }
  } else {
    // Fallback without full group calendar: include our club's real pending matches + balanced opponent slots
    const myRealPending = fallbackMyPlan.filter(m => !m.jugado);
    const neededHome = standings.map(r =>
      Math.max(0, halfMatches - (r.home?.pj ?? Math.round(r.pj / 2))),
    );
    const neededAway = standings.map(r =>
      Math.max(0, halfMatches - (r.away?.pj ?? Math.floor(r.pj / 2))),
    );

    const myIdx = models.findIndex(m => m.isMyTeam);
    for (const m of myRealPending) {
      const hIdx = findTeamIdx(m.local);
      const aIdx = findTeamIdx(m.visitante);
      if (hIdx === -1 || aIdx === -1 || hIdx === aIdx) continue;
      fixtures.push({ homeIdx: hIdx, awayIdx: aIdx });
      remHomeCounts[hIdx] += 1;
      remAwayCounts[aIdx] += 1;
      if (neededHome[hIdx] > 0) neededHome[hIdx] -= 1;
      if (neededAway[aIdx] > 0) neededAway[aIdx] -= 1;

      if (hIdx === myIdx) {
        const opp = standings[aIdx];
        sosAccum[myIdx] += (opp.pj > 0 ? opp.puntos / opp.pj : 1.35) - 0.18;
        sosCounts[myIdx] += 1;
      } else if (aIdx === myIdx) {
        const opp = standings[hIdx];
        sosAccum[myIdx] += (opp.pj > 0 ? opp.puntos / opp.pj : 1.35) + 0.22;
        sosCounts[myIdx] += 1;
      }
    }

    const totalRemainingPerTeam = standings.map(r => Math.max(0, totalMatches - (r.pj || 0)));
    for (let i = 0; i < n; i++) {
      const targetRem = Math.max(0, totalRemainingPerTeam[i] - (remHomeCounts[i] + remAwayCounts[i]));
      const hNeed = Math.min(targetRem, neededHome[i]);
      const aNeed = Math.max(0, targetRem - hNeed);
      if (hNeed === 0 && aNeed === 0) continue;

      const avgOppPool = Array.from({ length: n }, (_, k) => k).filter(k => k !== i);
      for (let slot = 0; slot < hNeed; slot++) {
        const oppIdx = avgOppPool[(i * 3 + slot * 5) % avgOppPool.length];
        fixtures.push({ homeIdx: i, awayIdx: oppIdx });
        remHomeCounts[i] += 1;
        // Weight only once symmetrically by halving opponent side count when needed
      }
      for (let slot = 0; slot < aNeed; slot++) {
        const oppIdx = avgOppPool[(i * 7 + slot * 3 + 1) % avgOppPool.length];
        fixtures.push({ homeIdx: oppIdx, awayIdx: i });
        remAwayCounts[i] += 1;
      }
    }
  }

  // Analytical expected outcome per fixture
  const fixtureProbs: FixtureProb[] = fixtures.map(fx => {
    const h = models[fx.homeIdx];
    const a = models[fx.awayIdx];
    const lambdaH = clampNum(muH * h.alphaH * a.betaA * h.momH, 0.25, 4.2);
    const lambdaA = clampNum(muA * a.alphaA * h.betaH * a.momA, 0.2, 3.8);
    const out = dixonColesOutcome(lambdaH, lambdaA);
    return {
      homeIdx: fx.homeIdx,
      awayIdx: fx.awayIdx,
      ...out,
      expGdDiff: lambdaH - lambdaA,
    };
  });

  // In full group calendar mode, every fixture updates both teams. In fallback synthetic mode, only credit each club's own scheduled count.
  const xPts = new Float64Array(n);
  const xGd = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    xPts[i] = standings[i].puntos;
    xGd[i] = standings[i].gf - standings[i].gc;
  }

  const remFixturesDone = new Array<number>(n).fill(0);
  const targetRemForCap = standings.map(r => Math.max(0, totalMatches - (r.pj || 0)));

  for (const fp of fixtureProbs) {
    if (usedFullGroupCalendar) {
      xPts[fp.homeIdx] += 3 * fp.pHomeWin + fp.pDraw;
      xPts[fp.awayIdx] += 3 * fp.pAwayWin + fp.pDraw;
      xGd[fp.homeIdx] += fp.expGdDiff;
      xGd[fp.awayIdx] -= fp.expGdDiff;
    } else {
      if (remFixturesDone[fp.homeIdx] < targetRemForCap[fp.homeIdx]) {
        xPts[fp.homeIdx] += 3 * fp.pHomeWin + fp.pDraw;
        xGd[fp.homeIdx] += fp.expGdDiff;
        remFixturesDone[fp.homeIdx] += 1;
      }
      if (remFixturesDone[fp.awayIdx] < targetRemForCap[fp.awayIdx]) {
        xPts[fp.awayIdx] += 3 * fp.pAwayWin + fp.pDraw;
        xGd[fp.awayIdx] -= fp.expGdDiff;
        remFixturesDone[fp.awayIdx] += 1;
      }
    }
  }

  // Deterministic Monte Carlo simulation
  const seed = standings.reduce((acc, r) => (acc * 31 + r.puntos * 7 + r.pj * 3 + r.gf) | 0, 1234567);
  const rand = mulberry32(seed);
  const directPromoCounts = new Int32Array(n);
  const playoffCounts = new Int32Array(n);
  const relegationCounts = new Int32Array(n);
  const simPts = new Int32Array(n);
  const simGd = new Float64Array(n);
  const order = Array.from({ length: n }, (_, i) => i);

  for (let run = 0; run < SIMULATION_RUNS; run++) {
    for (let i = 0; i < n; i++) {
      simPts[i] = standings[i].puntos;
      simGd[i] = standings[i].gf - standings[i].gc;
      remFixturesDone[i] = 0;
    }

    for (const fp of fixtureProbs) {
      const r = rand();
      const homePts = r < fp.pHomeWin ? 3 : r < fp.pHomeWin + fp.pDraw ? 1 : 0;
      const awayPts = homePts === 3 ? 0 : homePts === 1 ? 1 : 3;

      if (usedFullGroupCalendar) {
        simPts[fp.homeIdx] += homePts;
        simPts[fp.awayIdx] += awayPts;
        simGd[fp.homeIdx] += fp.expGdDiff * 0.5;
        simGd[fp.awayIdx] -= fp.expGdDiff * 0.5;
      } else {
        if (remFixturesDone[fp.homeIdx] < targetRemForCap[fp.homeIdx]) {
          simPts[fp.homeIdx] += homePts;
          simGd[fp.homeIdx] += fp.expGdDiff * 0.5;
          remFixturesDone[fp.homeIdx] += 1;
        }
        if (remFixturesDone[fp.awayIdx] < targetRemForCap[fp.awayIdx]) {
          simPts[fp.awayIdx] += awayPts;
          simGd[fp.awayIdx] -= fp.expGdDiff * 0.5;
          remFixturesDone[fp.awayIdx] += 1;
        }
      }
    }

    order.sort((a, b) => {
      if (simPts[b] !== simPts[a]) return simPts[b] - simPts[a];
      if (Math.abs(simGd[b] - simGd[a]) > 0.01) return simGd[b] - simGd[a];
      return standings[b].puntos - standings[a].puntos;
    });

    for (let pos = 1; pos <= n; pos++) {
      const teamIdx = order[pos - 1];
      if (zones.directPromotion > 0 && pos <= zones.directPromotion) {
        directPromoCounts[teamIdx] += 1;
      } else if (
        zones.playoff > 0 &&
        pos > zones.directPromotion &&
        pos <= zones.directPromotion + zones.playoff
      ) {
        playoffCounts[teamIdx] += 1;
      }
      if (zones.relegation > 0 && pos > n - zones.relegation) {
        relegationCounts[teamIdx] += 1;
      }
    }
  }

  const rawRows: ProjectedTeamRow[] = models.map((m, i) => {
    const row = m.row;
    const pj = Math.max(0, row.pj || 0);
    const remaining = Math.max(0, totalMatches - pj);
    const seasonPPP = pj > 0 ? row.puntos / pj : 0;
    const projectedPointsExact = xPts[i];
    const effectivePPP = remaining > 0 ? (projectedPointsExact - row.puntos) / remaining : seasonPPP;
    const sosAvg = sosCounts[i] > 0 ? sosAccum[i] / sosCounts[i] : 1.35;
    const sosLabel: ProjectedTeamRow['sosLabel'] =
      sosAvg >= 1.58 ? 'Exigente' : sosAvg <= 1.25 ? 'Favorable' : 'Media';

    const directPromoPct = (directPromoCounts[i] / SIMULATION_RUNS) * 100;
    const playoffPct = (playoffCounts[i] / SIMULATION_RUNS) * 100;
    const topZonePct = Math.min(100, directPromoPct + playoffPct);
    const relegationPct = (relegationCounts[i] / SIMULATION_RUNS) * 100;

    return {
      equipo: row.equipo,
      isMyTeam: m.isMyTeam,
      currentRank: row.posicion,
      projectedRank: row.posicion,
      pj,
      remaining,
      remainingHome: remHomeCounts[i],
      remainingAway: remAwayCounts[i],
      currentPoints: row.puntos,
      seasonPPP,
      recent5PPP: m.recent5PPP,
      effectivePPP,
      homePPP: m.homePPP,
      awayPPP: m.awayPPP,
      homeWinStreak: m.homeWinStreak,
      sosLabel,
      recent5: m.recent5,
      gfPerGame: pj > 0 ? row.gf / pj : 0,
      gcPerGame: pj > 0 ? row.gc / pj : 0,
      goalDiff: (row.gf || 0) - (row.gc || 0),
      projectedPointsExact,
      projectedPoints: Math.round(projectedPointsExact),
      directPromoPct,
      playoffPct,
      topZonePct,
      relegationPct,
      safetyPct: Math.max(0, 100 - relegationPct),
    };
  });

  const rows = [...rawRows]
    .sort((a, b) => {
      if (Math.abs(b.projectedPointsExact - a.projectedPointsExact) > 0.01) {
        return b.projectedPointsExact - a.projectedPointsExact;
      }
      if (b.goalDiff !== a.goalDiff) return b.goalDiff - a.goalDiff;
      return b.currentPoints - a.currentPoints;
    })
    .map((r, idx) => ({ ...r, projectedRank: idx + 1 }));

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
    usedFullGroupCalendar,
    simulationRuns: SIMULATION_RUNS,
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
