import { FedMatchDayItem, FedStandingRow } from '../../../types';
import { clubsMatch } from '../../../services/rfafConnectorService';
import {
  normalizeZones,
  StandingsZoneConfig,
} from './leagueProjectionService';

export type StandingsFilterMode = 'general' | 'home' | 'away' | 'form5';
export type ResultChar = 'V' | 'E' | 'D';

export interface HeadToHeadTiebreak {
  playedCount: number;
  myPoints: number;
  rivalPoints: number;
  myGoals: number;
  rivalGoals: number;
  status:
    | 'self'
    | 'won'
    | 'lost'
    | 'tied'
    | 'ahead_half'
    | 'behind_half'
    | 'tied_half'
    | 'pending';
  shortLabel: string;
  tooltip: string;
}

export interface ComputedStandingRow {
  posicion: number;
  originalRank: number;
  equipo: string;
  isMyTeam: boolean;
  puntos: number;
  pj: number;
  pg: number;
  pe: number;
  pp: number;
  gf: number;
  gc: number;
  dg: number;
  hasGoals: boolean;
  streak5: ResultChar[];
  homeWinStreak: number;
  h2h: HeadToHeadTiebreak;
}

export interface GroupMatchdayFixture {
  jornada: number;
  fecha: string;
  hora?: string;
  local: string;
  visitante: string;
  golesLocal?: number;
  golesVisitante?: number;
  jugado: boolean;
  localRank?: number;
  visitanteRank?: number;
  localPts?: number;
  visitantePts?: number;
  isOurMatch: boolean;
  duelBadge: {
    label: string;
    tone: 'emerald' | 'amber' | 'sky' | 'rose';
  } | null;
}

export interface GroupMatchdayViewModel {
  jornadas: number[];
  activeJornada: number;
  matches: GroupMatchdayFixture[];
  directDuelsCount: number;
  isPartialGroupData: boolean;
}

export interface RunInFixtureChip {
  jornada: number;
  fecha: string;
  isHome: boolean;
  opponent: string;
  opponentRank?: number;
  difficulty: 'easy' | 'medium' | 'hard';
}

export interface RunInTeamRow {
  equipo: string;
  posicion: number;
  puntos: number;
  isMyTeam: boolean;
  remainingHome: number;
  remainingAway: number;
  sosLabel: 'Favorable' | 'Media' | 'Exigente';
  avgDifficultyScore: number;
  upcoming: RunInFixtureChip[];
}

export function extractSeasonPlanMatches(
  seasonPlan: Record<string, any> | undefined,
  myClubName: string,
  teamId?: string,
): FedMatchDayItem[] {
  if (!seasonPlan || !myClubName) return [];
  const items: FedMatchDayItem[] = [];
  const seen = new Set<string>();

  Object.entries(seasonPlan).forEach(([key, rawDay]) => {
    if (!rawDay || typeof rawDay !== 'object') return;
    const day = rawDay as Record<string, any>;
    if (day.isMatchDay !== true && day.type !== 'match') return;
    if (teamId && day.teamId && day.teamId !== teamId) return;
    if (day.matchDetails?.competition && day.matchDetails.competition !== 'Liga') return;

    const fecha = day.dateString || (key.includes('_') ? key.split('_').pop() || key : key);
    const isHome = day.location === 'home' || day.matchDetails?.isHome === true;
    const opponent = (day.opponent || day.matchDetails?.opponent || '').trim();
    if (!opponent) return;

    const local = day.matchDetails?.localTeam || (isHome ? myClubName : opponent);
    const visitante = day.matchDetails?.visitorTeam || (isHome ? opponent : myClubName);
    const jornada = Number(day.rfafJornada || day.matchDetails?.jornada || 0) || items.length + 1;

    let golesLocal: number | undefined;
    let golesVisitante: number | undefined;
    const rawScore = typeof day.result === 'string' ? day.result : day.matchDetails?.score;
    if (typeof rawScore === 'string' && rawScore.includes('-')) {
      const parts = rawScore.split('-').map((s: string) => parseInt(s.trim(), 10));
      if (!Number.isNaN(parts[0]) && !Number.isNaN(parts[1])) {
        golesLocal = parts[0];
        golesVisitante = parts[1];
      }
    }

    const dedupeKey = `${jornada}:${isHome ? 'H' : 'A'}:${opponent.toLowerCase()}`;
    if (seen.has(dedupeKey)) return;
    seen.add(dedupeKey);

    items.push({
      jornada,
      fecha,
      hora: day.matchTime,
      local,
      visitante,
      golesLocal,
      golesVisitante,
      jugado: Boolean(
        day.isPlayed || (typeof golesLocal === 'number' && typeof golesVisitante === 'number'),
      ),
    });
  });

  return items.sort((a, b) => a.jornada - b.jornada || (a.fecha || '').localeCompare(b.fecha || ''));
}

export function countTrailingWins(seq: ResultChar[] = []): number {
  let count = 0;
  for (let i = seq.length - 1; i >= 0; i--) {
    if (seq[i] === 'V') count += 1;
    else break;
  }
  return count;
}

export function computeClubSequencesFromGroup(
  clubName: string,
  groupMatches: FedMatchDayItem[],
): {
  overall5: ResultChar[];
  home5: ResultChar[];
  away5: ResultChar[];
  homeWinStreak: number;
} {
  const played = groupMatches
    .filter(m => m.jugado && typeof m.golesLocal === 'number' && typeof m.golesVisitante === 'number')
    .slice()
    .sort((a, b) => a.jornada - b.jornada || (a.fecha || '').localeCompare(b.fecha || ''));

  const overall: ResultChar[] = [];
  const home: ResultChar[] = [];
  const away: ResultChar[] = [];

  for (const m of played) {
    const isHome = clubsMatch(m.local, clubName);
    const isAway = !isHome && clubsMatch(m.visitante, clubName);
    if (!isHome && !isAway) continue;
    const gf = isHome ? (m.golesLocal as number) : (m.golesVisitante as number);
    const ga = isHome ? (m.golesVisitante as number) : (m.golesLocal as number);
    const res: ResultChar = gf > ga ? 'V' : gf === ga ? 'E' : 'D';
    overall.push(res);
    if (isHome) home.push(res);
    else away.push(res);
  }

  return {
    overall5: overall.slice(-5),
    home5: home.slice(-5),
    away5: away.slice(-5),
    homeWinStreak: countTrailingWins(home),
  };
}

export function computeParticularH2H(params: {
  rivalClubName: string;
  myClubName: string;
  groupMatches: FedMatchDayItem[];
  seasonPlan?: Record<string, any>;
  teamId?: string;
}): HeadToHeadTiebreak {
  const { rivalClubName, myClubName, groupMatches, seasonPlan, teamId } = params;
  if (!myClubName || clubsMatch(rivalClubName, myClubName)) {
    return {
      playedCount: 0,
      myPoints: 0,
      rivalPoints: 0,
      myGoals: 0,
      rivalGoals: 0,
      status: 'self',
      shortLabel: '—',
      tooltip: 'Tu equipo',
    };
  }

  const groupH2H = groupMatches.filter(
    m =>
      m.jugado &&
      typeof m.golesLocal === 'number' &&
      typeof m.golesVisitante === 'number' &&
      ((clubsMatch(m.local, myClubName) && clubsMatch(m.visitante, rivalClubName)) ||
        (clubsMatch(m.local, rivalClubName) && clubsMatch(m.visitante, myClubName))),
  );

  const planMatches = extractSeasonPlanMatches(seasonPlan, myClubName, teamId).filter(
    m =>
      m.jugado &&
      typeof m.golesLocal === 'number' &&
      typeof m.golesVisitante === 'number' &&
      (clubsMatch(m.local, rivalClubName) || clubsMatch(m.visitante, rivalClubName)),
  );

  const source = groupH2H.length > 0 ? groupH2H : planMatches;
  const byCondition = new Map<'H' | 'A', FedMatchDayItem>();
  for (const m of source) {
    const myHome = clubsMatch(m.local, myClubName);
    byCondition.set(myHome ? 'H' : 'A', m);
  }

  const legs = Array.from(byCondition.values());
  if (legs.length === 0) {
    return {
      playedCount: 0,
      myPoints: 0,
      rivalPoints: 0,
      myGoals: 0,
      rivalGoals: 0,
      status: 'pending',
      shortLabel: 'Pendiente',
      tooltip: 'Sin enfrentamientos ligueros jugados todavía',
    };
  }

  let myPoints = 0;
  let rivalPoints = 0;
  let myGoals = 0;
  let rivalGoals = 0;
  const legSummaries: string[] = [];

  for (const m of legs) {
    const myHome = clubsMatch(m.local, myClubName);
    const mg = myHome ? (m.golesLocal as number) : (m.golesVisitante as number);
    const rg = myHome ? (m.golesVisitante as number) : (m.golesLocal as number);
    myGoals += mg;
    rivalGoals += rg;
    if (mg > rg) myPoints += 3;
    else if (mg < rg) rivalPoints += 3;
    else {
      myPoints += 1;
      rivalPoints += 1;
    }
    legSummaries.push(`${myHome ? 'Casa' : 'Fuera'} ${mg}-${rg}`);
  }

  if (legs.length === 1) {
    const gd = myGoals - rivalGoals;
    if (gd > 0) {
      return {
        playedCount: 1,
        myPoints,
        rivalPoints,
        myGoals,
        rivalGoals,
        status: 'ahead_half',
        shortLabel: `Ida + (${myGoals}-${rivalGoals})`,
        tooltip: `Solo ida disputada (${legSummaries[0]}). Ventaja parcial en particular.`,
      };
    }
    if (gd < 0) {
      return {
        playedCount: 1,
        myPoints,
        rivalPoints,
        myGoals,
        rivalGoals,
        status: 'behind_half',
        shortLabel: `Ida - (${myGoals}-${rivalGoals})`,
        tooltip: `Solo ida disputada (${legSummaries[0]}). En contra a falta de la vuelta.`,
      };
    }
    return {
      playedCount: 1,
      myPoints,
      rivalPoints,
      myGoals,
      rivalGoals,
      status: 'tied_half',
      shortLabel: `Ida = (${myGoals}-${rivalGoals})`,
      tooltip: `Solo ida disputada (${legSummaries[0]}). Se decidirá en la vuelta.`,
    };
  }

  const diffPts = myPoints - rivalPoints;
  const diffGoals = myGoals - rivalGoals;
  if (diffPts > 0 || (diffPts === 0 && diffGoals > 0)) {
    return {
      playedCount: 2,
      myPoints,
      rivalPoints,
      myGoals,
      rivalGoals,
      status: 'won',
      shortLabel: `Ganado ${myGoals}-${rivalGoals}`,
      tooltip: `Golaverage particular ganado (${legSummaries.join(' · ')}).`,
    };
  }
  if (diffPts < 0 || (diffPts === 0 && diffGoals < 0)) {
    return {
      playedCount: 2,
      myPoints,
      rivalPoints,
      myGoals,
      rivalGoals,
      status: 'lost',
      shortLabel: `Perdido ${myGoals}-${rivalGoals}`,
      tooltip: `Golaverage particular perdido (${legSummaries.join(' · ')}).`,
    };
  }
  return {
    playedCount: 2,
    myPoints,
    rivalPoints,
    myGoals,
    rivalGoals,
    status: 'tied',
    shortLabel: `Igualado ${myGoals}-${rivalGoals}`,
    tooltip: `Golaverage particular empatado (${legSummaries.join(' · ')}): desempata DG general.`,
  };
}

export function computeFilteredStandings(params: {
  standings: FedStandingRow[];
  groupMatches: FedMatchDayItem[];
  mode: StandingsFilterMode;
  seasonPlan?: Record<string, any>;
  myClubName: string;
  teamId?: string;
}): { rows: ComputedStandingRow[]; hasModeData: boolean } {
  const { standings, groupMatches, mode, seasonPlan, myClubName, teamId } = params;
  const mySeasonFallback = computeClubSequencesFromGroup(
    myClubName,
    extractSeasonPlanMatches(seasonPlan, myClubName, teamId),
  );
  const playedGroupCount = groupMatches.filter(
    m => m.jugado && typeof m.golesLocal === 'number' && typeof m.golesVisitante === 'number',
  ).length;

  const baseRows: ComputedStandingRow[] = standings.map(row => {
    const isMyTeam = Boolean(myClubName && clubsMatch(row.equipo, myClubName));
    const seqs = playedGroupCount > 0 ? computeClubSequencesFromGroup(row.equipo, groupMatches) : null;
    const streak5 =
      seqs && seqs.overall5.length > 0
        ? seqs.overall5
        : row.ultimos5 && row.ultimos5.length > 0
        ? row.ultimos5
        : isMyTeam
        ? mySeasonFallback.overall5
        : [];
    const homeWinStreak =
      seqs && seqs.home5.length > 0
        ? seqs.homeWinStreak
        : row.homeStreak?.length
        ? countTrailingWins(row.homeStreak)
        : isMyTeam
        ? mySeasonFallback.homeWinStreak
        : 0;
    const h2h = computeParticularH2H({
      rivalClubName: row.equipo,
      myClubName,
      groupMatches,
      seasonPlan,
      teamId,
    });

    if (mode === 'general') {
      return {
        posicion: row.posicion,
        originalRank: row.posicion,
        equipo: row.equipo,
        isMyTeam,
        puntos: row.puntos,
        pj: row.pj,
        pg: row.pg,
        pe: row.pe,
        pp: row.pp,
        gf: row.gf,
        gc: row.gc,
        dg: row.gf - row.gc,
        hasGoals: true,
        streak5,
        homeWinStreak,
        h2h,
      };
    }

    if (mode === 'home' || mode === 'away') {
      const split = mode === 'home' ? row.home : row.away;
      if (!split) {
        return {
          posicion: row.posicion,
          originalRank: row.posicion,
          equipo: row.equipo,
          isMyTeam,
          puntos: 0,
          pj: 0,
          pg: 0,
          pe: 0,
          pp: 0,
          gf: 0,
          gc: 0,
          dg: 0,
          hasGoals: false,
          streak5,
          homeWinStreak,
          h2h,
        };
      }
      const hasGoals = typeof split.gf === 'number' && typeof split.gc === 'number';
      const gf = split.gf ?? 0;
      const gc = split.gc ?? 0;
      return {
        posicion: row.posicion,
        originalRank: row.posicion,
        equipo: row.equipo,
        isMyTeam,
        puntos: split.pg * 3 + split.pe,
        pj: split.pj,
        pg: split.pg,
        pe: split.pe,
        pp: split.pp,
        gf,
        gc,
        dg: hasGoals ? gf - gc : 0,
        hasGoals,
        streak5:
          mode === 'home'
            ? seqs?.home5?.length
              ? seqs.home5
              : row.homeStreak || []
            : seqs?.away5?.length
            ? seqs.away5
            : row.awayStreak || [],
        homeWinStreak,
        h2h,
      };
    }

    // mode === 'form5'
    const playedLast5 = groupMatches
      .filter(
        m =>
          m.jugado &&
          typeof m.golesLocal === 'number' &&
          typeof m.golesVisitante === 'number' &&
          (clubsMatch(m.local, row.equipo) || clubsMatch(m.visitante, row.equipo)),
      )
      .slice()
      .sort((a, b) => a.jornada - b.jornada)
      .slice(-5);

    if (playedLast5.length > 0) {
      let pg = 0, pe = 0, pp = 0, gf = 0, gc = 0;
      for (const m of playedLast5) {
        const isH = clubsMatch(m.local, row.equipo);
        const f = isH ? (m.golesLocal as number) : (m.golesVisitante as number);
        const c = isH ? (m.golesVisitante as number) : (m.golesLocal as number);
        gf += f;
        gc += c;
        if (f > c) pg++;
        else if (f === c) pe++;
        else pp++;
      }
      return {
        posicion: row.posicion,
        originalRank: row.posicion,
        equipo: row.equipo,
        isMyTeam,
        puntos: pg * 3 + pe,
        pj: playedLast5.length,
        pg,
        pe,
        pp,
        gf,
        gc,
        dg: gf - gc,
        hasGoals: true,
        streak5,
        homeWinStreak,
        h2h,
      };
    }

    const fallback5 = streak5.slice(-5);
    const pg = fallback5.filter(r => r === 'V').length;
    const pe = fallback5.filter(r => r === 'E').length;
    const pp = fallback5.filter(r => r === 'D').length;
    return {
      posicion: row.posicion,
      originalRank: row.posicion,
      equipo: row.equipo,
      isMyTeam,
      puntos: pg * 3 + pe,
      pj: fallback5.length,
      pg,
      pe,
      pp,
      gf: 0,
      gc: 0,
      dg: 0,
      hasGoals: false,
      streak5: fallback5,
      homeWinStreak,
      h2h,
    };
  });

  if (mode === 'general') {
    return { rows: baseRows, hasModeData: baseRows.length > 0 };
  }

  const hasModeData =
    mode === 'form5'
      ? playedGroupCount > 10 || baseRows.filter(r => r.pj > 0).length > 1
      : baseRows.some(r => r.pj > 0);

  const sorted = [...baseRows]
    .sort((a, b) => {
      if (b.puntos !== a.puntos) return b.puntos - a.puntos;
      if (b.dg !== a.dg) return b.dg - a.dg;
      if (b.gf !== a.gf) return b.gf - a.gf;
      return a.originalRank - b.originalRank;
    })
    .map((r, idx) => ({ ...r, posicion: idx + 1 }));

  return { rows: sorted, hasModeData };
}

export function computeGroupMatchdayView(params: {
  standings: FedStandingRow[];
  groupMatches: FedMatchDayItem[];
  seasonPlan?: Record<string, any>;
  myClubName: string;
  zones?: Partial<StandingsZoneConfig>;
  selectedJornada?: number;
  teamId?: string;
}): GroupMatchdayViewModel {
  const { standings, groupMatches, seasonPlan, myClubName, selectedJornada, teamId } = params;
  const zones = normalizeZones(params.zones);
  const rankMap = new Map(standings.map(r => [r.equipo, r]));
  const findStanding = (name: string) =>
    rankMap.get(name) || standings.find(r => clubsMatch(r.equipo, name));
  const myRow = standings.find(r => myClubName && clubsMatch(r.equipo, myClubName));

  const isPartialGroupData = groupMatches.length === 0;
  const sourceMatches =
    groupMatches.length > 0
      ? groupMatches
      : extractSeasonPlanMatches(seasonPlan, myClubName, teamId);

  const maxJorFromMatches = sourceMatches.reduce((m, x) => Math.max(m, x.jornada || 0), 0);
  const totalJor = Math.max(
    standings.length > 1 ? (standings.length - 1) * 2 : 30,
    maxJorFromMatches,
  );
  const jornadas = Array.from({ length: totalJor }, (_, i) => i + 1);

  const nextUnplayed = sourceMatches
    .filter(m => !m.jugado)
    .sort((a, b) => a.jornada - b.jornada)[0]?.jornada;
  const activeJornada = selectedJornada || nextUnplayed || maxJorFromMatches || 1;

  const rawDayMatches = sourceMatches.filter(m => m.jornada === activeJornada);
  const matches: GroupMatchdayFixture[] = rawDayMatches.map(m => {
    const lRow = findStanding(m.local);
    const vRow = findStanding(m.visitante);
    const isOurMatch = Boolean(
      myClubName && (clubsMatch(m.local, myClubName) || clubsMatch(m.visitante, myClubName)),
    );

    let duelBadge: GroupMatchdayFixture['duelBadge'] = null;
    if (isOurMatch) {
      duelBadge = { label: 'Nuestro Partido', tone: 'emerald' };
    } else if (
      myRow &&
      lRow &&
      vRow &&
      Math.abs(lRow.puntos - myRow.puntos) <= 4 &&
      Math.abs(vRow.puntos - myRow.puntos) <= 4
    ) {
      duelBadge = { label: 'Duelo Rival Directo', tone: 'amber' };
    } else if (
      lRow &&
      vRow &&
      lRow.posicion <= zones.directPromotion + Math.max(zones.playoff, 2) &&
      vRow.posicion <= zones.directPromotion + Math.max(zones.playoff, 2)
    ) {
      duelBadge = { label: 'Duelo Zona Alta', tone: 'sky' };
    } else if (
      zones.relegation > 0 &&
      lRow &&
      vRow &&
      lRow.posicion > standings.length - zones.relegation - 2 &&
      vRow.posicion > standings.length - zones.relegation - 2
    ) {
      duelBadge = { label: 'Duelo Permanencia', tone: 'rose' };
    }

    return {
      jornada: m.jornada,
      fecha: m.fecha,
      hora: m.hora,
      local: m.local,
      visitante: m.visitante,
      golesLocal: m.golesLocal,
      golesVisitante: m.golesVisitante,
      jugado: Boolean(m.jugado),
      localRank: lRow?.posicion,
      visitanteRank: vRow?.posicion,
      localPts: lRow?.puntos,
      visitantePts: vRow?.puntos,
      isOurMatch,
      duelBadge,
    };
  });

  const sortedMatches = [...matches].sort((a, b) => Number(b.isOurMatch) - Number(a.isOurMatch));
  const directDuelsCount = sortedMatches.filter(m => m.duelBadge && !m.isOurMatch).length;

  return {
    jornadas,
    activeJornada,
    matches: sortedMatches,
    directDuelsCount,
    isPartialGroupData,
  };
}

export function computeRunInComparison(params: {
  standings: FedStandingRow[];
  groupMatches: FedMatchDayItem[];
  seasonPlan?: Record<string, any>;
  myClubName: string;
  teamId?: string;
  horizon?: number;
}): { rows: RunInTeamRow[]; hasFullGroupCalendar: boolean } {
  const { standings, groupMatches, seasonPlan, myClubName, teamId, horizon = 6 } = params;
  if (standings.length === 0) return { rows: [], hasFullGroupCalendar: false };

  const findStanding = (name: string) => standings.find(r => clubsMatch(r.equipo, name));
  const myRow = myClubName ? findStanding(myClubName) : standings[0];

  let selected = standings.slice(0, 5);
  if (myRow) {
    const closeByPts = standings.filter(
      r =>
        clubsMatch(r.equipo, myRow.equipo) ||
        Math.abs(r.puntos - myRow.puntos) <= 5 ||
        Math.abs(r.posicion - myRow.posicion) <= 2,
    );
    selected = closeByPts
      .slice()
      .sort((a, b) => {
        const distA = Math.abs(a.puntos - myRow.puntos);
        const distB = Math.abs(b.puntos - myRow.puntos);
        if (distA !== distB) return distA - distB;
        return a.posicion - b.posicion;
      })
      .slice(0, 5)
      .sort((a, b) => a.posicion - b.posicion);
  }

  const unplayedGroup = groupMatches
    .filter(m => !m.jugado)
    .slice()
    .sort((a, b) => a.jornada - b.jornada || (a.fecha || '').localeCompare(b.fecha || ''));
  const hasFullGroupCalendar = unplayedGroup.length >= standings.length;
  const fallbackMyPlan = extractSeasonPlanMatches(seasonPlan, myClubName, teamId).filter(
    m => !m.jugado,
  );

  const totalMatches = standings.length > 1 ? (standings.length - 1) * 2 : 30;
  const halfSeason = Math.ceil(totalMatches / 2);

  const rows: RunInTeamRow[] = selected.map(teamRow => {
    const isMyTeam = Boolean(myClubName && clubsMatch(teamRow.equipo, myClubName));
    const fixtures = hasFullGroupCalendar
      ? unplayedGroup.filter(
          m => clubsMatch(m.local, teamRow.equipo) || clubsMatch(m.visitante, teamRow.equipo),
        )
      : isMyTeam
      ? fallbackMyPlan
      : [];

    const remainingHome =
      fixtures.length > 0
        ? fixtures.filter(m => clubsMatch(m.local, teamRow.equipo)).length
        : Math.max(0, halfSeason - (teamRow.home?.pj ?? Math.round(teamRow.pj / 2)));
    const remainingAway =
      fixtures.length > 0
        ? fixtures.filter(m => clubsMatch(m.visitante, teamRow.equipo)).length
        : Math.max(0, halfSeason - (teamRow.away?.pj ?? Math.floor(teamRow.pj / 2)));

    const upcoming: RunInFixtureChip[] = fixtures.slice(0, horizon).map(m => {
      const isHome = clubsMatch(m.local, teamRow.equipo);
      const opponent = isHome ? m.visitante : m.local;
      const oppRow = findStanding(opponent);
      const oppPpp = oppRow && oppRow.pj > 0 ? oppRow.puntos / oppRow.pj : 1.35;
      const adjusted = oppPpp + (isHome ? -0.18 : 0.22);
      const difficulty: RunInFixtureChip['difficulty'] =
        adjusted >= 1.65 ? 'hard' : adjusted <= 1.15 ? 'easy' : 'medium';

      return {
        jornada: m.jornada,
        fecha: m.fecha,
        isHome,
        opponent,
        opponentRank: oppRow?.posicion,
        difficulty,
      };
    });

    const avgDifficultyScore =
      upcoming.length > 0
        ? upcoming.reduce((sum, u) => {
            const oppRow = findStanding(u.opponent);
            const oppPpp = oppRow && oppRow.pj > 0 ? oppRow.puntos / oppRow.pj : 1.35;
            return sum + oppPpp + (u.isHome ? -0.18 : 0.22);
          }, 0) / upcoming.length
        : 1.35;

    const sosLabel: RunInTeamRow['sosLabel'] =
      avgDifficultyScore >= 1.6 ? 'Exigente' : avgDifficultyScore <= 1.25 ? 'Favorable' : 'Media';

    return {
      equipo: teamRow.equipo,
      posicion: teamRow.posicion,
      puntos: teamRow.puntos,
      isMyTeam,
      remainingHome,
      remainingAway,
      sosLabel,
      avgDifficultyScore,
      upcoming,
    };
  });

  return { rows, hasFullGroupCalendar };
}
