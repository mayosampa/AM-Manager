import type { MatchEvent, MatchTeamStats, Player, TeamSideStats } from '../../../types';

export const DEFAULT_TEAM_STATS: MatchTeamStats = {
  myTeam: { shotsOnTarget: 0, shotsOffTarget: 0, corners: 0, fouls: 0, offsides: 0, yellowCards: 0, redCards: 0, possession: 50 },
  rival: { shotsOnTarget: 0, shotsOffTarget: 0, corners: 0, fouls: 0, offsides: 0, yellowCards: 0, redCards: 0, possession: 50 },
};

function normalizeSanitizedPlayer(obj: Record<string, any>): Player | null {
  if (!obj || typeof obj !== 'object' || !obj.id) return null;
  const safeName = typeof obj.name === 'string' && obj.name.trim() ? obj.name.trim() : 'Jugador';
  return {
    ...obj,
    id: String(obj.id),
    name: safeName,
    number: obj.number !== undefined && obj.number !== null ? obj.number : 0,
    position: typeof obj.position === 'string' && obj.position ? obj.position : 'MC',
    positionGroup: (obj.positionGroup as Player['positionGroup']) || 'Centrocampista',
    status: (obj.status as Player['status']) || 'available',
  } as Player;
}

export function sanitizePlayerList(idsOrPlayers: unknown, roster: Player[]): Player[] {
  if (!Array.isArray(idsOrPlayers)) return [];
  const validRoster = Array.isArray(roster) ? roster.filter((p): p is Player => Boolean(p && p.id)) : [];
  const rosterById = new Map<string, Player>(validRoster.map(p => [String(p.id), p]));
  const seen = new Set<string>();
  const result: Player[] = [];

  for (const item of idsOrPlayers) {
    if (!item) continue;
    let resolved: Player | null = null;
    if (typeof item === 'string') {
      resolved = rosterById.get(item) || null;
    } else if (typeof item === 'object' && (item as any).id) {
      const obj = item as Record<string, any>;
      resolved = rosterById.get(String(obj.id)) || normalizeSanitizedPlayer(obj);
    }
    if (resolved && !seen.has(resolved.id)) {
      seen.add(resolved.id);
      result.push(resolved);
    }
  }
  return result.filter(Boolean);
}

export function formatSafeSpanishDate(rawDate: unknown, fallback = 'Por determinar'): string {
  if (typeof rawDate !== 'string') return fallback;
  const trimmed = rawDate.trim();
  if (!trimmed) return fallback;
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const [yyyy, mm, dd] = trimmed.split('-');
    return `${dd}/${mm}/${yyyy}`;
  }
  return trimmed;
}

export function resolveCallUpLabels(upcomingMatch: any, homeStadium?: string): { rival: string; fecha: string; hora: string; campo: string } {
  const details = upcomingMatch?.matchDetails && typeof upcomingMatch.matchDetails === 'object' ? upcomingMatch.matchDetails : {};
  const rival =
    (typeof upcomingMatch?.opponent === 'string' && upcomingMatch.opponent.trim()) ||
    (typeof details.opponent === 'string' && details.opponent.trim()) ||
    'Rival';
  const fecha = formatSafeSpanishDate(upcomingMatch?.dateString || upcomingMatch?.date, 'Por determinar');
  const hora =
    (typeof upcomingMatch?.time === 'string' && upcomingMatch.time.trim()) ||
    (typeof details.time === 'string' && details.time.trim()) ||
    'Por determinar';
  const rawLocation = details.location || upcomingMatch?.location;
  const campo =
    rawLocation === 'home'
      ? homeStadium || 'Local'
      : rawLocation === 'away'
      ? 'Visitante'
      : typeof rawLocation === 'string' && rawLocation.trim()
      ? rawLocation.trim()
      : homeStadium || 'Por determinar';
  return { rival, fecha, hora, campo };
}

export function buildSafeUpcomingMatch(
  rawMatch: any,
  opts: {
    todayIso: string;
    homeStadium?: string;
    teamId?: string;
    callablePlayers: Player[];
    isAdHoc?: boolean;
  }
): Record<string, any> {
  const callableIds = (opts.callablePlayers || []).filter(Boolean).map(p => p.id);
  const safeDate =
    !opts.isAdHoc && rawMatch && typeof rawMatch.date === 'string' && rawMatch.date.trim()
      ? rawMatch.date.trim()
      : !opts.isAdHoc && rawMatch && typeof rawMatch.dateString === 'string' && rawMatch.dateString.trim()
      ? rawMatch.dateString.trim()
      : opts.todayIso;

  if (!rawMatch || typeof rawMatch !== 'object' || opts.isAdHoc) {
    const comp = opts.isAdHoc ? 'Amistoso' : 'Liga';
    return {
      date: safeDate,
      dateString: safeDate,
      planKey: safeDate,
      opponent: 'Rival',
      location: 'home',
      time: 'Por determinar',
      isMatchDay: true,
      teamId: opts.teamId,
      calledUpPlayers: callableIds,
      matchDetails: {
        opponent: 'Rival',
        date: safeDate,
        isHome: true,
        location: opts.homeStadium || '',
        competition: comp,
        matchType: comp,
        time: '',
      },
    };
  }

  const rawDetails = rawMatch.matchDetails && typeof rawMatch.matchDetails === 'object' ? rawMatch.matchDetails : {};
  const opponent =
    (typeof rawMatch.opponent === 'string' && rawMatch.opponent.trim()) ||
    (typeof rawDetails.opponent === 'string' && rawDetails.opponent.trim()) ||
    'Rival';
  const isHome = rawMatch.location === 'home' || rawDetails.isHome === true || (rawMatch.location !== 'away' && rawDetails.isHome !== false);
  const matchType =
    (typeof rawDetails.matchType === 'string' && rawDetails.matchType.trim()) ||
    (typeof rawDetails.competition === 'string' && rawDetails.competition.trim()) ||
    (typeof rawMatch.competition === 'string' && rawMatch.competition.trim()) ||
    'Liga';
  const locationText =
    (typeof rawDetails.location === 'string' && rawDetails.location.trim()) ||
    (typeof rawMatch.location === 'string' && rawMatch.location !== 'home' && rawMatch.location !== 'away' ? rawMatch.location.trim() : '') ||
    (isHome ? opts.homeStadium || '' : '');
  const timeText =
    (typeof rawMatch.time === 'string' && rawMatch.time.trim()) ||
    (typeof rawDetails.time === 'string' && rawDetails.time.trim()) ||
    '';

  const normalizedCallUp = Array.isArray(rawMatch.calledUpPlayers)
    ? rawMatch.calledUpPlayers.filter((id: unknown): id is string => typeof id === 'string' && id.trim().length > 0)
    : callableIds;

  return {
    ...rawMatch,
    date: safeDate,
    dateString: typeof rawMatch.dateString === 'string' && rawMatch.dateString.trim() ? rawMatch.dateString : safeDate,
    planKey: rawMatch.planKey || safeDate,
    opponent,
    time: timeText || 'Por determinar',
    calledUpPlayers: normalizedCallUp,
    matchDetails: {
      ...rawDetails,
      opponent,
      date: safeDate,
      isHome,
      location: locationText,
      competition: rawDetails.competition || matchType,
      matchType,
      time: timeText,
    },
  };
}

function sanitizeSideStats(raw: unknown): TeamSideStats {
  const s = raw && typeof raw === 'object' ? (raw as Record<string, any>) : {};
  const poss = typeof s.possession === 'number' && Number.isFinite(s.possession) ? Math.max(0, Math.min(100, s.possession)) : 50;
  return {
    shotsOnTarget: Math.max(0, Number(s.shotsOnTarget) || 0),
    shotsOffTarget: Math.max(0, Number(s.shotsOffTarget) || 0),
    corners: Math.max(0, Number(s.corners) || 0),
    fouls: Math.max(0, Number(s.fouls) || 0),
    offsides: Math.max(0, Number(s.offsides) || 0),
    yellowCards: Math.max(0, Number(s.yellowCards) || 0),
    redCards: Math.max(0, Number(s.redCards) || 0),
    possession: poss,
  };
}

export function sanitizeTeamStats(raw: unknown): MatchTeamStats {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, any>) : {};
  return {
    myTeam: sanitizeSideStats(obj.myTeam),
    rival: sanitizeSideStats(obj.rival),
  };
}

export interface SanitizedLiveMatchSession {
  onField: Player[];
  availableBench: Player[];
  initialStarters: Player[];
  initialBenchPlayers: Player[];
  isRunning: boolean;
  accumulated: number;
  startTime: number;
  displayTime: number;
  period: '1st_half' | 'halftime' | '2nd_half' | 'finished';
  addedTime: { firstHalf: number; secondHalf: number; total: number };
  score: { home: number; away: number };
  events: MatchEvent[];
  teamStats: MatchTeamStats;
  matchSyncDate: string;
  captainId: string | null;
  matchConfig: {
    opponent: string;
    type: 'Liga' | 'Amistoso' | 'Copa' | 'Torneo';
    myTeamName: string;
    condition: 'Local' | 'Visitante';
    halfDuration: number;
  };
}

const VALID_PERIODS = new Set(['1st_half', 'halftime', '2nd_half', 'finished']);
const VALID_TYPES = new Set(['Liga', 'Amistoso', 'Copa', 'Torneo']);

export function sanitizeLiveMatchSession(
  rawSession: unknown,
  roster: Player[],
  fallbackSquad: Player[],
  fallbackBench: Player[],
  todayIso: string
): SanitizedLiveMatchSession | null {
  try {
    if (!rawSession || typeof rawSession !== 'object') return null;
    const raw = rawSession as Record<string, any>;
    const mc = raw.matchConfig;
    if (!mc || typeof mc !== 'object' || typeof mc.opponent !== 'string') return null;

    const mergedRoster = roster.length > 0 ? roster : [...fallbackSquad, ...fallbackBench];
    const cleanOnField = sanitizePlayerList(raw.onField, mergedRoster);
    const cleanBench = sanitizePlayerList(raw.availableBench, mergedRoster);
    const cleanInitStarters = sanitizePlayerList(raw.initialStarters, mergedRoster);
    const cleanInitBench = sanitizePlayerList(raw.initialBenchPlayers, mergedRoster);

    const safeEvents = Array.isArray(raw.events)
      ? raw.events
          .filter((ev: any): ev is MatchEvent => Boolean(ev && typeof ev === 'object' && ev.id && typeof ev.type === 'string'))
          .map((ev: any) => ({ ...ev, time: Number(ev.time) || 0 }))
      : [];

    const rawScore = raw.score && typeof raw.score === 'object' ? raw.score : {};
    const rawAdded = raw.addedTime && typeof raw.addedTime === 'object' ? raw.addedTime : {};

    return {
      onField: cleanOnField.length > 0 ? cleanOnField : fallbackSquad,
      availableBench: cleanBench,
      initialStarters: cleanInitStarters.length > 0 ? cleanInitStarters : cleanOnField,
      initialBenchPlayers: cleanInitBench,
      isRunning: Boolean(raw.isRunning),
      accumulated: Math.max(0, Number(raw.accumulated) || 0),
      startTime: Number(raw.startTime) || Date.now(),
      displayTime: Math.max(0, Number(raw.displayTime) || 0),
      period: VALID_PERIODS.has(raw.period) ? raw.period : '1st_half',
      addedTime: {
        firstHalf: Number(rawAdded.firstHalf) || 0,
        secondHalf: Number(rawAdded.secondHalf) || 0,
        total: Number(rawAdded.total) || 0,
      },
      score: {
        home: Math.max(0, Number(rawScore.home) || 0),
        away: Math.max(0, Number(rawScore.away) || 0),
      },
      events: safeEvents,
      teamStats: sanitizeTeamStats(raw.teamStats),
      matchSyncDate: typeof raw.matchSyncDate === 'string' && raw.matchSyncDate.trim() ? raw.matchSyncDate : todayIso,
      captainId: typeof raw.captainId === 'string' ? raw.captainId : null,
      matchConfig: {
        opponent: String(mc.opponent || 'Rival'),
        type: VALID_TYPES.has(mc.type) ? mc.type : 'Liga',
        myTeamName: String(mc.myTeamName || 'Mi Equipo'),
        condition: mc.condition === 'Visitante' ? 'Visitante' : 'Local',
        halfDuration: Math.max(1, Number(mc.halfDuration) || 45),
      },
    };
  } catch {
    return null;
  }
}
