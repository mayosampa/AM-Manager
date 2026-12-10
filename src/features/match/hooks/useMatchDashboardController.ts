import { useEffect, useMemo, useState } from 'react';
import { MOCK_PLAYERS } from '../../../data/players';
import type { Player } from '../../../types';
import { useTeam } from '../../../context/TeamContext';
import { cacheService } from '../../../services/cacheService';
import { db, matchSessionKey } from '../../../services/db';
import { getLocalTodayDateString, getPendingScheduledMatches, reconcileSeasonPlanWithHistory } from '../../../services/matchSync';
import { computeHeadToHead } from '../../rivals/services/rivalsService';
import { isCallable } from '../../squad/domain/availability';
import { sanitizeExternalHttpsUrl } from '../../../shared/utils/urlSanitizer';
import { buildSafeUpcomingMatch, sanitizePlayerList } from '../domain/matchSanitizer';

export type MatchPhase = 'hub' | 'callup' | 'live' | 'manual';

export function useMatchDashboardController() {
  const [phase, setPhase] = useState<MatchPhase>('hub');
  const { activeTeam, updateTeam, teamSettings } = useTeam();

  const roster = useMemo(
    () => (Array.isArray(activeTeam?.players) ? activeTeam.players.filter((p): p is Player => Boolean(p && p.id)) : MOCK_PLAYERS),
    [activeTeam?.players]
  );
  const basePlayers = useMemo(() => roster.filter(isCallable), [roster]);
  const suspendedPlayers = useMemo(() => roster.filter(p => p.isActive !== false && p.isSuspended), [roster]);

  const [squad, setSquad] = useState<Player[]>(() => basePlayers);
  const [selectedMatchKey, setSelectedMatchKey] = useState<string | null>(null);
  const [rawPlan, setRawPlan] = useState<Record<string, any>>(() =>
    cacheService.get<Record<string, any>>(activeTeam?.id ? `plan_${activeTeam.id}` : 'global_plan', {})
  );
  const [savedMatchesList, setSavedMatchesList] = useState<any[]>(() =>
    activeTeam?.id ? cacheService.get<any[]>(`matches_${activeTeam.id}`, []) : []
  );
  const [scoutingModal, setScoutingModal] = useState<{ open: boolean; rivalName?: string }>({ open: false });
  const [rfafModal, setRfafModal] = useState<{ open: boolean; tab?: 'calendar' | 'standings' }>({ open: false });
  const [isAdHoc, setIsAdHoc] = useState(false);
  const [hasActiveSession, setHasActiveSession] = useState(false);

  useEffect(() => {
    if (phase !== 'hub') return;
    let isMounted = true;
    const loadMatches = async () => {
      let plan: any = {};
      let savedMatches: any[] = [];
      try {
        [plan, savedMatches] = await Promise.all([
          db.getSeasonPlan(activeTeam?.id),
          activeTeam?.id ? db.getMatches(activeTeam.id) : Promise.resolve([]),
        ]);
      } catch {
        /* ignore */
      }
      if (!isMounted) return;
      setSavedMatchesList(savedMatches || []);
      const { plan: reconciledPlan, changed: planNeedsHealing } = reconcileSeasonPlanWithHistory(
        plan || {},
        savedMatches || [],
        activeTeam?.id
      );
      setRawPlan(reconciledPlan || {});
      if (planNeedsHealing) db.saveSeasonPlan(reconciledPlan, activeTeam?.id).catch(console.error);
    };
    loadMatches();
    return () => {
      isMounted = false;
    };
  }, [phase, activeTeam?.id]);

  const allUnplayed = useMemo(
    () => getPendingScheduledMatches(rawPlan || {}, savedMatchesList || [], activeTeam?.id),
    [rawPlan, savedMatchesList, activeTeam?.id]
  );
  const pastUnplayed = useMemo(() => allUnplayed.filter(m => m.isPast), [allUnplayed]);
  const recentPastUnplayed = useMemo(() => allUnplayed.filter(m => m.isRecentPast), [allUnplayed]);
  const futureUnplayed = useMemo(() => allUnplayed.filter(m => !m.isPast), [allUnplayed]);

  const upcomingMatch = useMemo(() => {
    if (selectedMatchKey) {
      const preserved = allUnplayed.find(m => (m.planKey || m.date) === selectedMatchKey);
      if (preserved) return preserved;
    }
    if (recentPastUnplayed.length > 0) return recentPastUnplayed[recentPastUnplayed.length - 1];
    return futureUnplayed[0] || allUnplayed[0] || null;
  }, [allUnplayed, selectedMatchKey, recentPastUnplayed, futureUnplayed]);

  const safeActiveMatch = useMemo(
    () =>
      buildSafeUpcomingMatch(upcomingMatch, {
        todayIso: getLocalTodayDateString(),
        homeStadium: teamSettings?.homeStadium,
        teamId: activeTeam?.id,
        callablePlayers: basePlayers,
        isAdHoc,
      }),
    [upcomingMatch, teamSettings?.homeStadium, activeTeam?.id, basePlayers, isAdHoc]
  );

  const upcomingRivalName = upcomingMatch?.opponent || upcomingMatch?.matchDetails?.opponent || '';
  const upcomingH2H = useMemo(
    () => (upcomingRivalName && savedMatchesList.length > 0 ? computeHeadToHead(upcomingRivalName, savedMatchesList) : null),
    [upcomingRivalName, savedMatchesList]
  );

  const officialSanctionsUrl = useMemo(() => {
    const safeUrl = sanitizeExternalHttpsUrl(teamSettings?.rfafLink?.competitionUrl);
    return safeUrl || 'https://www.rfaf.es/pnfg/NPcd/NFG_VisCompeticiones?cod_primaria=1000120';
  }, [teamSettings?.rfafLink?.competitionUrl]);

  useEffect(() => {
    try {
      const requestedDate = sessionStorage.getItem('am_selected_match_date');
      if (requestedDate && allUnplayed.length > 0) {
        sessionStorage.removeItem('am_selected_match_date');
        const found = allUnplayed.find(
          m => m.date === requestedDate || m.planKey === requestedDate || String(m.planKey || '').endsWith(requestedDate)
        );
        if (found) setSelectedMatchKey(found.planKey || found.date);
      }
    } catch {
      /* ignore */
    }
  }, [allUnplayed]);

  useEffect(() => {
    if (phase !== 'callup') return;
    const rawIds =
      !isAdHoc && upcomingMatch
        ? Array.isArray(upcomingMatch.calledUpPlayers)
          ? upcomingMatch.calledUpPlayers
          : basePlayers.map(p => p.id)
        : isAdHoc && Array.isArray(activeTeam?.activeCallUp) && activeTeam.activeCallUp.length > 0
        ? activeTeam.activeCallUp
        : basePlayers.map(p => p.id);
    const resolved = sanitizePlayerList(rawIds, basePlayers);
    setSquad(resolved.length > 0 ? resolved : basePlayers);
  }, [phase, isAdHoc, upcomingMatch, basePlayers, activeTeam?.activeCallUp]);

  useEffect(() => {
    db.getAppState(matchSessionKey(activeTeam?.id))
      .then(data => setHasActiveSession(Boolean(data && data.matchConfig)))
      .catch(() => setHasActiveSession(false));
  }, [phase, activeTeam?.id]);

  const openCallUpPhase = (adHoc: boolean) => {
    setIsAdHoc(adHoc);
    setPhase('callup');
  };

  const startLiveMatch = (adHoc: boolean) => {
    setIsAdHoc(adHoc);
    const rawIds =
      !adHoc && upcomingMatch && Array.isArray(upcomingMatch.calledUpPlayers) && upcomingMatch.calledUpPlayers.length > 0
        ? upcomingMatch.calledUpPlayers
        : adHoc && Array.isArray(activeTeam?.activeCallUp) && activeTeam.activeCallUp.length > 0
        ? activeTeam.activeCallUp
        : basePlayers;
    const resolved = sanitizePlayerList(rawIds, basePlayers);
    setSquad(resolved.length > 0 ? resolved : basePlayers);
    setPhase('live');
  };

  const saveCallUp = async (squadIds: string[]) => {
    if (!isAdHoc && upcomingMatch) {
      const matchKey = upcomingMatch.planKey || upcomingMatch.date;
      const existingDay = rawPlan?.[matchKey] || rawPlan?.[upcomingMatch.date] || upcomingMatch;
      const targetKey = rawPlan?.[matchKey] ? matchKey : rawPlan?.[upcomingMatch.date] ? upcomingMatch.date : matchKey;
      const { planKey: _pk, ...cleanDay } = existingDay;
      const updatedPlan = {
        ...(rawPlan || {}),
        [targetKey]: {
          ...cleanDay,
          dateString: cleanDay.dateString || upcomingMatch.date,
          calledUpPlayers: squadIds,
          teamId: cleanDay.teamId || activeTeam?.id,
        },
      };
      setRawPlan(updatedPlan);
      await db.saveSeasonPlan(updatedPlan, activeTeam?.id);
    } else if (isAdHoc && activeTeam && updateTeam) {
      await updateTeam(activeTeam.id, { activeCallUp: squadIds });
    }
  };

  const refreshPlan = () => {
    db.getSeasonPlan(activeTeam?.id)
      .then(plan => setRawPlan(plan || {}))
      .catch(console.error);
  };

  const safeLiveSquad = useMemo(() => {
    const clean = sanitizePlayerList(squad, roster);
    return clean.length > 0 ? clean : basePlayers;
  }, [squad, roster, basePlayers]);

  return {
    phase, setPhase, activeTeam, teamSettings, roster, basePlayers, suspendedPlayers,
    squad, setSquad, safeLiveSquad, selectedMatchKey, setSelectedMatchKey, savedMatchesList,
    scoutingModal, setScoutingModal, rfafModal, setRfafModal, isAdHoc, setIsAdHoc,
    hasActiveSession, setHasActiveSession, allUnplayed, pastUnplayed, futureUnplayed,
    upcomingMatch, safeActiveMatch, upcomingRivalName, upcomingH2H, officialSanctionsUrl,
    openCallUpPhase, startLiveMatch, saveCallUp, refreshPlan,
  };
}
