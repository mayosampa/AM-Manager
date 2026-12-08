import {
  addDays,
  differenceInCalendarDays,
  endOfWeek,
  format,
  parseISO,
  startOfDay,
  startOfWeek,
  subDays,
} from 'date-fns';
import type { FedStandingRow, MatchRecord, Player } from '../../../types';
import { isActiveRoster, isCallable } from '../../squad/domain/availability';
import { calculateTeamDiscipline } from '../../discipline/domain/disciplineCalculator';
import { deduplicateStandingsRows, findStandingForClub } from '../../../services/rfafConnectorService';

export type CoachActivityStatus = 'active' | 'stale' | 'inactive';

export interface ClubAgendaMatchItem {
  id: string;
  teamId: string;
  teamName: string;
  modality: 'F7' | 'F11';
  opponent: string;
  date: string;
  time: string;
  condition: 'Local' | 'Visitante';
  competition: string;
  hasClosedCallUp: boolean;
  calledUpCount: number;
}

export interface ClubInspectorPlayerItem {
  id: string;
  number: number;
  name: string;
  position: string;
  originOrLicense?: string;
  isJuvenil: boolean;
  availabilityLabel: 'Disponible' | 'Lesión' | 'Sanción' | 'No disp.';
  availabilityTone: 'emerald' | 'amber' | 'red' | 'slate';
  cycleYellows: number;
  cycleLimit: number;
  isWarned: boolean;
  disciplineReason: string;
}

export interface ClubInspectorSessionItem {
  date: string;
  title: string;
  tasksCount: number;
  taskTitles: string[];
  presentCount: number;
  absentCount: number;
  absentNames: string[];
}

export interface ClubInspectorMatchItem {
  id: string;
  date: string;
  opponent: string;
  matchType: string;
  condition: 'Local' | 'Visitante';
  myScore: number;
  rivalScore: number;
  result: 'Victoria' | 'Empate' | 'Derrota' | 'Jugado';
}

export interface ClubTeamOverview {
  id: string;
  name: string;
  modality: 'F7' | 'F11';
  ownerUserId?: string;
  coachName?: string;
  attendance30dPct: number | null;
  sessions30dCount: number;
  sessionsThisWeekCount: number;
  sessionsCount: number;
  lastActivityDate: string | null;
  daysSinceLastActivity: number | null;
  activityStatus: CoachActivityStatus;
  playersCount: number;
  availableCount: number;
  injuredCount: number;
  suspendedCount: number;
  unavailableCount: number;
  warnedCount: number;
  juvenilCount: number;
  isShortSquad: boolean;
  matchesPlayed: number;
  wins: number;
  draws: number;
  losses: number;
  competitionName: string | null;
  groupName: string | null;
  leaguePosition: number | null;
  leaguePoints: number | null;
  leagueRecord: { pj: number; pg: number; pe: number; pp: number; gf: number; gc: number } | null;
  leagueStreak: Array<'V' | 'E' | 'D'>;
  players: ClubInspectorPlayerItem[];
  recentSessions: ClubInspectorSessionItem[];
  recentMatches: ClubInspectorMatchItem[];
  upcomingMatches: ClubAgendaMatchItem[];
}

export interface ClubDashboardAnalyticsResult {
  teams: ClubTeamOverview[];
  upcomingMatches10d: ClubAgendaMatchItem[];
  nextFallbackMatch: ClubAgendaMatchItem | null;
  totalPlayers: number;
  totalMatches: number;
  totalSessions: number;
}

export interface RawClubTeamRow {
  id: string;
  name?: string | null;
  modality?: string | null;
  players?: any[] | null;
  active_call_up?: string[] | null;
  user_id?: string | null;
}

export interface RawClubMatchRow {
  id?: string | null;
  team_id?: string | null;
  data?: any;
}

export interface RawClubPlanRow {
  id?: string | null;
  data?: Record<string, any> | null;
}

export interface ClubCoachLookupItem {
  userId: string;
  fullName?: string;
  email?: string;
}

function safeIsoDate(raw?: string | null): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return null;
  const parsed = parseISO(trimmed);
  return Number.isNaN(parsed.getTime()) ? null : trimmed;
}

function isTrainingDay(day: any): boolean {
  if (!day || typeof day !== 'object') return false;
  if (day.isMatchDay || day.type === 'match' || day.isRestDay || day.type === 'rest') return false;
  return Boolean(
    day.type === 'training' ||
      (Array.isArray(day.plannedExercises) && day.plannedExercises.length > 0) ||
      (Array.isArray(day.attendedPlayers) && day.attendedPlayers.length > 0) ||
      (Array.isArray(day.absentPlayers) && day.absentPlayers.length > 0) ||
      (typeof day.sessionTitle === 'string' && day.sessionTitle.trim().length > 0)
  );
}

function isPlayerPresentInSession(day: any, playerId: string): boolean {
  if (Array.isArray(day.attendedPlayers)) {
    return day.attendedPlayers.includes(playerId);
  }
  if (Array.isArray(day.absentPlayers)) {
    return !day.absentPlayers.includes(playerId);
  }
  return true;
}

function resolveMatchScores(m: any): { myScore: number; rivalScore: number } {
  if (typeof m?.myScore === 'number' && typeof m?.rivalScore === 'number') {
    return { myScore: m.myScore, rivalScore: m.rivalScore };
  }
  const home = Number(m?.score?.home ?? 0);
  const away = Number(m?.score?.away ?? 0);
  if (m?.condition === 'Visitante') {
    return { myScore: away, rivalScore: home };
  }
  return { myScore: home, rivalScore: away };
}

function deriveRecentStreak(
  standingRow: FedStandingRow | undefined,
  sortedMatches: MatchRecord[]
): Array<'V' | 'E' | 'D'> {
  if (Array.isArray(standingRow?.ultimos5) && standingRow.ultimos5.length > 0) {
    return standingRow.ultimos5.slice(-5);
  }
  const results: Array<'V' | 'E' | 'D'> = [];
  for (const m of sortedMatches) {
    if (m.matchResult === 'Victoria') results.push('V');
    else if (m.matchResult === 'Empate') results.push('E');
    else if (m.matchResult === 'Derrota') results.push('D');
  }
  return results.slice(-5);
}

function buildCoachNameMap(members?: ClubCoachLookupItem[]): Map<string, string> {
  const map = new Map<string, string>();
  for (const m of members || []) {
    if (!m.userId) continue;
    const label = m.fullName?.trim() || m.email?.split('@')[0] || '';
    if (label) map.set(m.userId, label);
  }
  return map;
}

export function buildClubDashboardAnalytics(params: {
  teamRows: RawClubTeamRow[];
  matchRows: RawClubMatchRow[];
  planRows: RawClubPlanRow[];
  members?: ClubCoachLookupItem[];
  referenceDate?: Date;
}): ClubDashboardAnalyticsResult {
  const now = params.referenceDate ? new Date(params.referenceDate) : new Date();
  const todayStart = startOfDay(now);
  const todayKey = format(todayStart, 'yyyy-MM-dd');
  const minus30Key = format(subDays(todayStart, 30), 'yyyy-MM-dd');
  const plus10Key = format(addDays(todayStart, 10), 'yyyy-MM-dd');
  const weekStartKey = format(startOfWeek(todayStart, { weekStartsOn: 1 }), 'yyyy-MM-dd');
  const weekEndKey = format(endOfWeek(todayStart, { weekStartsOn: 1 }), 'yyyy-MM-dd');

  const coachByUserId = buildCoachNameMap(params.members);

  const matchesByTeam = new Map<string, MatchRecord[]>();
  for (const row of params.matchRows || []) {
    const tid = row.team_id || row.data?.teamId;
    if (!tid) continue;
    const arr = matchesByTeam.get(tid) || [];
    arr.push({ ...(row.data || {}), id: row.id || row.data?.id || `${tid}_${arr.length}`, teamId: tid });
    matchesByTeam.set(tid, arr);
  }

  const plansByTeam = new Map<string, Record<string, any>>();
  const settingsByTeam = new Map<string, any>();
  for (const row of params.planRows || []) {
    const idStr = String(row.id || '');
    if (idStr.startsWith('plan_')) {
      plansByTeam.set(idStr.slice(5), row.data || {});
    } else if (idStr.startsWith('settings_')) {
      settingsByTeam.set(idStr.slice(9), row.data || {});
    }
  }

  const allClubUpcoming: ClubAgendaMatchItem[] = [];

  const teams: ClubTeamOverview[] = (params.teamRows || []).map(row => {
    const teamId = row.id;
    const teamName = row.name || 'Equipo';
    const modality: 'F7' | 'F11' = row.modality === 'F7' ? 'F7' : 'F11';
    const rawPlayers = (Array.isArray(row.players) ? row.players.filter(Boolean) : []) as Player[];
    const activePlayers = rawPlayers.filter(isActiveRoster);
    const activeById = new Map(activePlayers.map(p => [p.id, p]));

    const teamMatches = [...(matchesByTeam.get(teamId) || [])].sort((a, b) =>
      String(a.date || '').localeCompare(String(b.date || ''))
    );
    const teamSettings = settingsByTeam.get(teamId) || {};
    const teamPlan = plansByTeam.get(teamId) || {};

    const competitionName: string | null =
      teamSettings?.officialCompetitionLink?.competitionName || teamSettings?.rfafLink?.competicion || null;
    const groupName: string | null =
      teamSettings?.officialCompetitionLink?.groupName || teamSettings?.rfafLink?.grupo || null;

    const isJuvenilTeam =
      /juvenil/i.test(teamName) ||
      /juvenil/i.test(competitionName || '') ||
      (activePlayers.length > 0 && activePlayers.every(p => /juvenil/i.test(p.originOrLicense || '')));

    const disciplineMap = calculateTeamDiscipline(activePlayers, teamMatches, teamSettings?.disciplineRules);

    let availableCount = 0;
    let injuredCount = 0;
    let suspendedCount = 0;
    let unavailableCount = 0;
    let warnedCount = 0;
    let juvenilCount = 0;

    const inspectorPlayers: ClubInspectorPlayerItem[] = activePlayers
      .map(p => {
        const disc = disciplineMap[p.id];
        const isEffSuspended = Boolean(p.isSuspended || disc?.status === 'sancionado');
        const isJuv = Boolean(p.originOrLicense && /juvenil/i.test(p.originOrLicense));
        if (isJuv) juvenilCount += 1;

        let availabilityLabel: ClubInspectorPlayerItem['availabilityLabel'] = 'Disponible';
        let availabilityTone: ClubInspectorPlayerItem['availabilityTone'] = 'emerald';

        if (isEffSuspended) {
          suspendedCount += 1;
          availabilityLabel = 'Sanción';
          availabilityTone = 'red';
        } else if (p.status === 'injured') {
          injuredCount += 1;
          availabilityLabel = 'Lesión';
          availabilityTone = 'amber';
        } else if (p.status === 'unavailable' || !isCallable(p)) {
          unavailableCount += 1;
          availabilityLabel = 'No disp.';
          availabilityTone = 'slate';
        } else {
          availableCount += 1;
        }

        const isWarned = !isEffSuspended && disc?.status === 'apercibido';
        if (isWarned) warnedCount += 1;

        return {
          id: p.id,
          number: Number(p.number || 0),
          name: p.name || 'Jugador',
          position: p.position || p.positionGroup || 'SIN POS',
          originOrLicense: p.originOrLicense,
          isJuvenil: isJuv,
          availabilityLabel,
          availabilityTone,
          cycleYellows: disc?.cycleYellows ?? 0,
          cycleLimit: disc?.cycleLimit ?? 5,
          isWarned,
          disciplineReason: disc?.reasonLabel || '',
        };
      })
      .sort((a, b) => (a.number || 999) - (b.number || 999) || a.name.localeCompare(b.name));

    const isShortSquad = modality === 'F7' ? availableCount < 9 : availableCount < 14;

    let sessionsCount = 0;
    let sessionsThisWeekCount = 0;
    let sessions30dCount = 0;
    let attendanceNumerator = 0;
    let attendanceDenominator = 0;
    let latestActivityDate: string | null = null;

    const trainingSessionsList: ClubInspectorSessionItem[] = [];
    const teamUpcomingMatches: ClubAgendaMatchItem[] = [];

    for (const [planKey, day] of Object.entries(teamPlan)) {
      if (!day || typeof day !== 'object') continue;
      const dateKey = safeIsoDate(day.dateString || planKey);
      if (!dateKey) continue;

      if (isTrainingDay(day)) {
        sessionsCount += 1;
        if (dateKey >= weekStartKey && dateKey <= weekEndKey) {
          sessionsThisWeekCount += 1;
        }
        if (dateKey <= todayKey && (!latestActivityDate || dateKey > latestActivityDate)) {
          latestActivityDate = dateKey;
        }

        let presentInDay = 0;
        const absentNames: string[] = [];
        for (const p of activePlayers) {
          const present = isPlayerPresentInSession(day, p.id);
          if (present) {
            presentInDay += 1;
          } else {
            absentNames.push(p.name);
          }
        }

        if (dateKey >= minus30Key && dateKey <= todayKey) {
          sessions30dCount += 1;
          for (const p of activePlayers) {
            const isReinforcement = !isJuvenilTeam && Boolean(p.originOrLicense && /juvenil/i.test(p.originOrLicense));
            const present = isPlayerPresentInSession(day, p.id);
            if (isReinforcement) {
              if (present) {
                attendanceNumerator += 1;
                attendanceDenominator += 1;
              }
            } else {
              attendanceDenominator += 1;
              if (present) attendanceNumerator += 1;
            }
          }
        }

        const planned = Array.isArray(day.plannedExercises) ? day.plannedExercises : [];
        trainingSessionsList.push({
          date: dateKey,
          title: (day.sessionTitle || '').trim() || `Sesión ${format(parseISO(dateKey), 'dd/MM')}`,
          tasksCount: planned.length,
          taskTitles: planned.map((ex: any) => ex?.title || ex?.name || 'Tarea').slice(0, 4),
          presentCount: presentInDay,
          absentCount: absentNames.length,
          absentNames,
        });
      } else if ((day.isMatchDay || day.type === 'match') && dateKey >= todayKey && !day.matchDetails?.played) {
        const opp = (day.matchDetails?.opponent || day.opponent || 'Rival por confirmar').trim();
        const isHome = day.matchDetails?.isHome === true || day.location === 'home';
        const calledIds = Array.isArray(day.calledUpPlayers) ? day.calledUpPlayers : [];
        teamUpcomingMatches.push({
          id: `${teamId}_${dateKey}_${opp}`,
          teamId,
          teamName,
          modality,
          opponent: opp,
          date: dateKey,
          time: String(day.matchDetails?.time || '').trim(),
          condition: isHome ? 'Local' : 'Visitante',
          competition: String(day.matchDetails?.competition || competitionName || 'Liga').trim(),
          hasClosedCallUp: calledIds.length > 0,
          calledUpCount: calledIds.length,
        });
      }
    }

    teamUpcomingMatches.sort((a, b) => a.date.localeCompare(b.date) || (a.time || '99:99').localeCompare(b.time || '99:99'));
    if (teamUpcomingMatches.length > 0 && !teamUpcomingMatches[0].hasClosedCallUp && Array.isArray(row.active_call_up) && row.active_call_up.length > 0) {
      teamUpcomingMatches[0] = {
        ...teamUpcomingMatches[0],
        hasClosedCallUp: true,
        calledUpCount: row.active_call_up.length,
      };
    }
    allClubUpcoming.push(...teamUpcomingMatches);

    for (const m of teamMatches) {
      const mDate = safeIsoDate(m.date);
      if (mDate && mDate <= todayKey && (!latestActivityDate || mDate > latestActivityDate)) {
        latestActivityDate = mDate;
      }
    }

    let daysSinceLastActivity: number | null = null;
    let activityStatus: CoachActivityStatus = 'inactive';
    if (latestActivityDate) {
      daysSinceLastActivity = Math.max(0, differenceInCalendarDays(todayStart, parseISO(latestActivityDate)));
      activityStatus = daysSinceLastActivity <= 7 ? 'active' : 'stale';
    }

    const attendance30dPct =
      sessions30dCount > 0 && attendanceDenominator > 0
        ? Math.min(100, Math.round((attendanceNumerator / attendanceDenominator) * 100))
        : null;

    let wins = 0;
    let draws = 0;
    let losses = 0;
    for (const m of teamMatches) {
      if (m.matchResult === 'Victoria') wins += 1;
      else if (m.matchResult === 'Empate') draws += 1;
      else if (m.matchResult === 'Derrota') losses += 1;
    }

    const rawStandings = deduplicateStandingsRows(teamSettings?.rfafLink?.standings);
    const officialClubName =
      teamSettings?.officialCompetitionLink?.officialTeamName || teamSettings?.rfafLink?.clubRfaf || teamName;
    const standingRow = findStandingForClub(rawStandings, officialClubName);

    const recentSessions = trainingSessionsList
      .filter(s => s.date <= todayKey || s.tasksCount > 0)
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 12);

    const recentMatches: ClubInspectorMatchItem[] = [...teamMatches]
      .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))
      .slice(0, 12)
      .map(m => {
        const { myScore, rivalScore } = resolveMatchScores(m);
        return {
          id: m.id,
          date: safeIsoDate(m.date) || String(m.date || ''),
          opponent: m.opponent || 'Rival',
          matchType: m.matchType || 'Liga',
          condition: m.condition === 'Visitante' ? 'Visitante' : 'Local',
          myScore,
          rivalScore,
          result: m.matchResult || 'Jugado',
        };
      });

    void activeById;

    return {
      id: teamId,
      name: teamName,
      modality,
      ownerUserId: row.user_id || undefined,
      coachName: row.user_id ? coachByUserId.get(row.user_id) : undefined,
      attendance30dPct,
      sessions30dCount,
      sessionsThisWeekCount,
      sessionsCount,
      lastActivityDate: latestActivityDate,
      daysSinceLastActivity,
      activityStatus,
      playersCount: activePlayers.length,
      availableCount,
      injuredCount,
      suspendedCount,
      unavailableCount,
      warnedCount,
      juvenilCount,
      isShortSquad,
      matchesPlayed: teamMatches.length,
      wins,
      draws,
      losses,
      competitionName,
      groupName,
      leaguePosition: standingRow?.posicion ?? null,
      leaguePoints: standingRow?.puntos ?? null,
      leagueRecord: standingRow
        ? {
            pj: standingRow.pj,
            pg: standingRow.pg,
            pe: standingRow.pe,
            pp: standingRow.pp,
            gf: standingRow.gf,
            gc: standingRow.gc,
          }
        : null,
      leagueStreak: deriveRecentStreak(standingRow, teamMatches),
      players: inspectorPlayers,
      recentSessions,
      recentMatches,
      upcomingMatches: teamUpcomingMatches.slice(0, 8),
    };
  });

  allClubUpcoming.sort((a, b) => a.date.localeCompare(b.date) || (a.time || '99:99').localeCompare(b.time || '99:99'));
  const upcomingMatches10d = allClubUpcoming.filter(m => m.date >= todayKey && m.date <= plus10Key);
  const nextFallbackMatch = upcomingMatches10d.length === 0 ? allClubUpcoming[0] || null : null;

  return {
    teams,
    upcomingMatches10d,
    nextFallbackMatch,
    totalPlayers: teams.reduce((acc, t) => acc + t.playersCount, 0),
    totalMatches: teams.reduce((acc, t) => acc + t.matchesPlayed, 0),
    totalSessions: teams.reduce((acc, t) => acc + t.sessionsCount, 0),
  };
}
