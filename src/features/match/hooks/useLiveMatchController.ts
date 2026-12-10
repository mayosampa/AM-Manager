import { useEffect, useRef, useState } from 'react';
import type { EventType, MatchEvent, MatchTeamStats, Player, TeamSideStats } from '../../../types';
import { useTeam } from '../../../context/TeamContext';
import { db, matchSessionKey } from '../../../services/db';
import { getLocalTodayDateString } from '../../../services/matchSync';
import { getTeamStatKeyForEvent } from '../domain/liveMatchUtils';
import {
  DEFAULT_TEAM_STATS,
  sanitizePlayerList,
  sanitizeTeamStats,
  type SanitizedLiveMatchSession,
} from '../domain/matchSanitizer';

export interface LiveMatchConfig {
  opponent: string;
  type: 'Liga' | 'Amistoso' | 'Copa' | 'Torneo';
  myTeamName: string;
  condition: 'Local' | 'Visitante';
  halfDuration: number;
}

export interface LiveSetupFormState {
  opponent: string;
  type: 'Liga' | 'Amistoso' | 'Copa' | 'Torneo';
  myTeamName: string;
  condition: 'Local' | 'Visitante';
  halfDuration: number;
}

interface UseLiveMatchControllerArgs {
  squad: Player[];
  bench: Player[];
  scheduledMatch?: any;
  initialSession: SanitizedLiveMatchSession | null;
  onNavigate: (view: any) => void;
  onCancel?: () => void;
}

export function useLiveMatchController({
  squad,
  bench,
  scheduledMatch,
  initialSession,
  onNavigate,
  onCancel,
}: UseLiveMatchControllerArgs) {
  const { activeTeam, statMetrics } = useTeam();
  const roster = Array.isArray(activeTeam?.players) ? activeTeam.players.filter((p): p is Player => Boolean(p && p.id)) : [];
  const safeSquad = sanitizePlayerList(squad, roster);
  const safeBench = sanitizePlayerList(bench, roster);
  const allAvailable = sanitizePlayerList([...safeSquad, ...safeBench], roster);

  const restored = Boolean(initialSession?.matchConfig);
  const defaultDate = typeof scheduledMatch?.date === 'string' && scheduledMatch.date.trim()
    ? scheduledMatch.date.trim()
    : getLocalTodayDateString();

  const [onField, setOnField] = useState<Player[]>(() => (initialSession ? initialSession.onField : safeSquad));
  const [availableBench, setAvailableBench] = useState<Player[]>(() => (initialSession ? initialSession.availableBench : safeBench));
  const [isRunning, setIsRunning] = useState<boolean>(() => Boolean(initialSession?.isRunning));
  const [accumulated, setAccumulated] = useState<number>(() => initialSession?.accumulated ?? 0);
  const [startTime, setStartTime] = useState<number>(() => initialSession?.startTime ?? Date.now());
  const [displayTime, setDisplayTime] = useState<number>(() => {
    if (!initialSession) return 0;
    if (initialSession.isRunning) {
      return initialSession.accumulated + Math.max(0, Math.floor((Date.now() - initialSession.startTime) / 1000));
    }
    return initialSession.displayTime;
  });
  const [period, setPeriod] = useState<'1st_half' | 'halftime' | '2nd_half' | 'finished'>(() => initialSession?.period ?? '1st_half');
  const [addedTime, setAddedTime] = useState(() => initialSession?.addedTime ?? { firstHalf: 0, secondHalf: 0, total: 0 });
  const [score, setScore] = useState(() => initialSession?.score ?? { home: 0, away: 0 });
  const [events, setEvents] = useState<MatchEvent[]>(() => initialSession?.events ?? []);
  const [teamStats, setTeamStats] = useState<MatchTeamStats>(() => sanitizeTeamStats(initialSession?.teamStats ?? DEFAULT_TEAM_STATS));
  const [matchSyncDate, setMatchSyncDate] = useState<string>(() => initialSession?.matchSyncDate ?? defaultDate);
  const [matchConfig, setMatchConfig] = useState<LiveMatchConfig | null>(() => initialSession?.matchConfig ?? null);
  const [initialStarters, setInitialStarters] = useState<Player[]>(() => initialSession?.initialStarters ?? []);
  const [initialBenchPlayers, setInitialBenchPlayers] = useState<Player[]>(() => initialSession?.initialBenchPlayers ?? []);

  const [pendingEvent, setPendingEvent] = useState<EventType | null>(null);
  const [teamSelectEvent, setTeamSelectEvent] = useState<EventType | null>(null);
  const [isEndMatchModalOpen, setIsEndMatchModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const savingLockRef = useRef(false);
  const [saveToast, setSaveToast] = useState(false);
  const [isMetricsModalOpen, setIsMetricsModalOpen] = useState(false);
  const [showTacticalBoardModal, setShowTacticalBoardModal] = useState(false);
  const [ownGoalModal, setOwnGoalModal] = useState<'choose' | 'contra_player' | null>(null);
  const [subStep, setSubStep] = useState<'out' | 'in'>('out');
  const [goalFlow, setGoalFlow] = useState<{ step: 'scorer' | 'question' | 'assister'; scorerId?: string } | null>(null);
  const [playerOutId, setPlayerOutId] = useState<string | null>(null);
  const [captainId, setCaptainId] = useState<string | null>(() => initialSession?.captainId ?? null);
  const [selectedStartersIds, setSelectedStartersIds] = useState<string[]>(() => safeSquad.map(p => p.id));
  const [setupForm, setSetupForm] = useState<LiveSetupFormState>({
    opponent: '',
    type: 'Liga',
    myTeamName: activeTeam?.name || 'Mi Equipo',
    condition: 'Local',
    halfDuration: activeTeam?.modality === 'F7' ? 30 : 45,
  });

  useEffect(() => {
    if (!scheduledMatch || restored) return;
    if (typeof scheduledMatch.date === 'string' && scheduledMatch.date.trim()) {
      setMatchSyncDate(scheduledMatch.date.trim());
    }
    const opponent =
      scheduledMatch.opponent || scheduledMatch.matchDetails?.opponent || scheduledMatch.title || '';
    const isHome = scheduledMatch.location === 'home' || scheduledMatch.matchDetails?.isHome === true;
    const competition = scheduledMatch.competition || scheduledMatch.matchDetails?.competition || 'Liga';
    setSetupForm(prev => ({
      ...prev,
      opponent: typeof opponent === 'string' ? opponent : '',
      condition: isHome ? 'Local' : 'Visitante',
      type: (['Liga', 'Amistoso', 'Copa', 'Torneo'].includes(competition) ? competition : 'Liga') as LiveSetupFormState['type'],
    }));
  }, [scheduledMatch, restored]);

  useEffect(() => {
    if (!isRunning) return;
    setDisplayTime(accumulated + Math.max(0, Math.floor((Date.now() - startTime) / 1000)));
    const timerId = setInterval(() => {
      setDisplayTime(accumulated + Math.max(0, Math.floor((Date.now() - startTime) / 1000)));
    }, 1000);
    return () => clearInterval(timerId);
  }, [isRunning, accumulated, startTime]);

  const stateRef = useRef({
    onField, availableBench, isRunning, accumulated, startTime, displayTime, period, addedTime,
    score, events, matchConfig, initialStarters, initialBenchPlayers, captainId, matchSyncDate, teamStats,
  });
  useEffect(() => {
    stateRef.current = {
      onField, availableBench, isRunning, accumulated, startTime, displayTime, period, addedTime,
      score, events, matchConfig, initialStarters, initialBenchPlayers, captainId, matchSyncDate, teamStats,
    };
  });

  const saveSession = () => {
    if (stateRef.current.matchConfig) {
      db.saveAppState(matchSessionKey(activeTeam?.id), stateRef.current).catch(console.error);
    }
  };

  useEffect(() => {
    const id = setInterval(saveSession, 10000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => { saveSession(); }, [events, period, isRunning, score, teamStats]);

  useEffect(() => {
    if (matchConfig) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') handleExitSetup(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [matchConfig, onCancel, onNavigate]);

  const adjustTeamStat = (side: 'myTeam' | 'rival', key: keyof Omit<TeamSideStats, 'possession'>, delta: number) => {
    setTeamStats(prev => ({
      ...prev,
      [side]: { ...prev[side], [key]: Math.max(0, (prev[side]?.[key] || 0) + delta) },
    }));
  };

  const updatePossession = (myPct: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(myPct)));
    setTeamStats(prev => ({
      ...prev,
      myTeam: { ...prev.myTeam, possession: clamped },
      rival: { ...prev.rival, possession: 100 - clamped },
    }));
  };

  const toggleTimer = () => {
    if (isRunning) {
      setAccumulated(prev => prev + Math.max(0, Math.floor((Date.now() - startTime) / 1000)));
      setIsRunning(false);
    } else {
      setStartTime(Date.now());
      setIsRunning(true);
    }
  };

  const cancelEvent = () => {
    setPendingEvent(null);
    setTeamSelectEvent(null);
    setPlayerOutId(null);
    setGoalFlow(null);
    setOwnGoalModal(null);
  };

  const handleEventSelect = (type: EventType) => {
    if (type === 'goal') { setGoalFlow({ step: 'scorer' }); setPendingEvent(null); setTeamSelectEvent(null); return; }
    if (type === 'sub') { setTeamSelectEvent(null); setPendingEvent('sub'); setSubStep('out'); setPlayerOutId(null); return; }
    if (type === 'assist') { setTeamSelectEvent(null); setPendingEvent('assist'); return; }
    const teamSelectable: EventType[] = ['shot_on_target', 'shot_off_target', 'corner', 'offside', 'foul', 'yellow_card', 'yellow', 'red_card', 'red'];
    if (teamSelectable.includes(type)) { setPendingEvent(null); setTeamSelectEvent(type); return; }
    setPendingEvent(type);
  };

  const handleSelectTeamForAction = (team: 'myTeam' | 'rival') => {
    if (!teamSelectEvent) return;
    const action = teamSelectEvent;
    const statKey = getTeamStatKeyForEvent(action);
    if (team === 'rival') {
      if (statKey) adjustTeamStat('rival', statKey, 1);
      setEvents(prev => [{ id: Math.random().toString(36).substring(2, 9), type: action, playerId: 'rival', time: displayTime }, ...prev]);
      setTeamSelectEvent(null);
    } else if (action === 'corner') {
      if (statKey) adjustTeamStat('myTeam', statKey, 1);
      setEvents(prev => [{ id: Math.random().toString(36).substring(2, 9), type: action, playerId: 'team', time: displayTime }, ...prev]);
      setTeamSelectEvent(null);
    } else {
      setTeamSelectEvent(null);
      setPendingEvent(action);
    }
  };

  const finalizeGoal = (scorerId: string, assistId?: string) => {
    const isLocal = matchConfig?.condition === 'Local';
    setScore(prev => (isLocal ? { ...prev, home: prev.home + 1 } : { ...prev, away: prev.away + 1 }));
    setEvents(prev => [{ id: Math.random().toString(36).substring(2, 9), type: 'goal', playerId: scorerId, assistId, time: displayTime }, ...prev]);
    adjustTeamStat('myTeam', 'shotsOnTarget', 1);
    setGoalFlow(null);
  };

  const assignGoalScorer = (playerId: string) => {
    if (statMetrics?.assists === false) { finalizeGoal(playerId); return; }
    setGoalFlow({ step: 'question', scorerId: playerId });
  };

  const handleGoalQuestion = (hasAssist: boolean) => {
    if (!goalFlow?.scorerId) return;
    if (!hasAssist) finalizeGoal(goalFlow.scorerId);
    else setGoalFlow({ step: 'assister', scorerId: goalFlow.scorerId });
  };

  const assignGoalAssister = (playerId: string) => {
    if (goalFlow?.scorerId) finalizeGoal(goalFlow.scorerId, playerId);
  };

  const handleOwnGoalFavor = () => {
    const isLocal = matchConfig?.condition === 'Local';
    setScore(prev => (isLocal ? { ...prev, home: prev.home + 1 } : { ...prev, away: prev.away + 1 }));
    setEvents(prev => [{ id: Math.random().toString(36).substring(2, 9), type: 'own_goal', isOwnGoal: true, ownGoalSide: 'favor', playerId: 'rival', time: displayTime, notes: 'Gol en Propia (Rival)' }, ...prev]);
    cancelEvent();
  };

  const handleOwnGoalContra = (ourPlayerId?: string) => {
    const isLocal = matchConfig?.condition === 'Local';
    setScore(prev => (isLocal ? { ...prev, away: prev.away + 1 } : { ...prev, home: prev.home + 1 }));
    setEvents(prev => [{ id: Math.random().toString(36).substring(2, 9), type: 'own_goal', isOwnGoal: true, ownGoalSide: 'contra', playerId: ourPlayerId || 'team', time: displayTime, notes: 'Gol en Propia (P.P.)' }, ...prev]);
    setOwnGoalModal(null);
  };

  const handleRivalGoal = () => {
    const isLocal = matchConfig?.condition === 'Local';
    setScore(prev => (isLocal ? { ...prev, away: prev.away + 1 } : { ...prev, home: prev.home + 1 }));
    setEvents(prev => [{ id: Math.random().toString(36).substring(2, 9), type: 'goal', playerId: 'rival', time: displayTime }, ...prev]);
    adjustTeamStat('rival', 'shotsOnTarget', 1);
  };

  const assignEventToPlayer = (playerId: string) => {
    if (!pendingEvent) return;
    if (pendingEvent === 'sub') {
      if (subStep === 'out') { setPlayerOutId(playerId); setSubStep('in'); return; }
      const pOut = onField.find(p => p.id === playerOutId);
      const pIn = availableBench.find(p => p.id === playerId);
      if (pOut && pIn) {
        setOnField(prev => [...prev.filter(p => p.id !== pOut.id), pIn]);
        setAvailableBench(prev => [...prev.filter(p => p.id !== pIn.id), pOut]);
        setEvents(prev => [{ id: Math.random().toString(36).substring(2, 9), type: 'sub', playerId: pOut.id, playerInId: pIn.id, time: displayTime }, ...prev]);
      }
      cancelEvent();
      return;
    }
    setEvents(prev => [{ id: Math.random().toString(36).substring(2, 9), type: pendingEvent, playerId, time: displayTime }, ...prev]);
    const statKey = getTeamStatKeyForEvent(pendingEvent);
    if (statKey) adjustTeamStat('myTeam', statKey, 1);
    cancelEvent();
  };

  const handleDeleteEvent = (eventId: string) => {
    if (!window.confirm('¿Seguro que deseas deshacer este evento?')) return;
    const ev = events.find(e => e.id === eventId);
    if (!ev) return;
    const isLocal = matchConfig?.condition === 'Local';
    if (ev.type === 'sub' && ev.playerId && ev.playerInId) {
      const pOut = availableBench.find(p => p.id === ev.playerId) || initialStarters.find(p => p.id === ev.playerId);
      const pIn = onField.find(p => p.id === ev.playerInId);
      if (pOut && pIn) {
        setOnField(f => [...f.filter(p => p.id !== ev.playerInId), pOut]);
        setAvailableBench(b => [...b.filter(p => p.id !== ev.playerId), pIn]);
      }
    } else if (ev.type === 'own_goal' || ev.isOwnGoal) {
      const sideKey = ev.ownGoalSide === 'favor' ? (isLocal ? 'home' : 'away') : (isLocal ? 'away' : 'home');
      setScore(s => ({ ...s, [sideKey]: Math.max(0, s[sideKey] - 1) }));
    } else if (ev.type === 'goal') {
      const sideKey = ev.playerId === 'rival' ? (isLocal ? 'away' : 'home') : (isLocal ? 'home' : 'away');
      setScore(s => ({ ...s, [sideKey]: Math.max(0, s[sideKey] - 1) }));
    }
    if (ev.playerId && ev.playerId !== 'system') {
      const statKey = getTeamStatKeyForEvent(ev.type);
      if (statKey) adjustTeamStat(ev.playerId === 'rival' ? 'rival' : 'myTeam', statKey, -1);
    }
    setEvents(prev => prev.filter(e => e.id !== eventId));
  };

  const handleAddNote = () => {
    const text = window.prompt('Introduce una nota o apunte táctico rápido:');
    if (text && text.trim()) {
      setEvents(prev => [{ id: Math.random().toString(36).substring(2, 9), type: 'note', notes: text.trim(), time: displayTime }, ...prev]);
    }
  };

  const handlePeriodTransition = () => {
    const halfSec = (matchConfig?.halfDuration || 45) * 60;
    if (period === '1st_half') {
      setIsRunning(false);
      const added = displayTime > halfSec ? Math.ceil((displayTime - halfSec) / 60) : 0;
      setAddedTime(prev => ({ ...prev, firstHalf: added }));
      setEvents(prev => [{ id: Math.random().toString(36).substring(2, 9), type: 'period_end', playerId: 'system', time: displayTime, addedMinutes: added, periodLabel: 'Fin 1ª Parte' }, ...prev]);
      setPeriod('halftime');
    } else if (period === 'halftime') {
      setAccumulated(halfSec);
      setDisplayTime(halfSec);
      setStartTime(Date.now());
      setIsRunning(true);
      setPeriod('2nd_half');
    } else if (period === '2nd_half') {
      setIsEndMatchModalOpen(true);
    }
  };

  const confirmEndMatch = async () => {
    if (!matchConfig || savingLockRef.current || isSaving) return;
    savingLockRef.current = true;
    setIsSaving(true);
    try {
      setIsRunning(false);
      const isLocal = matchConfig.condition === 'Local';
      const myScore = isLocal ? score.home : score.away;
      const rivalScore = isLocal ? score.away : score.home;
      const matchResult = myScore > rivalScore ? 'Victoria' : myScore < rivalScore ? 'Derrota' : 'Empate';
      const matchData = {
        id: Math.random().toString(36).substring(2, 9),
        teamId: activeTeam?.id || 'default',
        date: matchSyncDate,
        score, events, duration: displayTime,
        squad: initialStarters.length > 0 ? initialStarters : onField,
        bench: initialStarters.length > 0 ? initialBenchPlayers : availableBench,
        opponent: matchConfig.opponent, matchType: matchConfig.type,
        matchResult: matchResult as 'Victoria' | 'Empate' | 'Derrota',
        myTeamName: matchConfig.myTeamName, condition: matchConfig.condition,
        myScore, rivalScore, teamStats,
      };
      await db.saveMatch(matchData);
      let seasonPlan = await db.getSeasonPlan(activeTeam?.id);
      if (!seasonPlan || typeof seasonPlan !== 'object') seasonPlan = {};
      const candidateKeys = Array.from(new Set([scheduledMatch?.planKey, scheduledMatch?.date, matchSyncDate, activeTeam?.id ? `${activeTeam.id}_${matchSyncDate}` : undefined].filter(Boolean) as string[]));
      const matchedKey = candidateKeys.find(k => seasonPlan[k] && (seasonPlan[k].isMatchDay === true || seasonPlan[k].type === 'match' || Boolean(scheduledMatch)));
      if (matchedKey || scheduledMatch) {
        const targetKey = matchedKey || scheduledMatch?.planKey || matchSyncDate;
        const existingDayPlan = (matchedKey ? seasonPlan[matchedKey] : null) || { dateString: matchSyncDate, teamId: activeTeam?.id, plannedExercises: [], isMatchDay: true, isRestDay: false, playersNeeded: 18 };
        const scoreStr = `${score.home} - ${score.away}`;
        seasonPlan[targetKey] = {
          ...existingDayPlan, teamId: activeTeam?.id || existingDayPlan.teamId, isMatchDay: true, completed: true, played: true, isPlayed: true, matchId: matchData.id, score: scoreStr,
          matchDetails: { ...(existingDayPlan.matchDetails || { opponent: matchConfig.opponent, isHome: isLocal, competition: matchConfig.type }), played: true, score: scoreStr },
        };
        for (const k of candidateKeys) {
          if (k !== targetKey && seasonPlan[k] && (seasonPlan[k].isMatchDay === true || seasonPlan[k].type === 'match')) delete seasonPlan[k];
        }
        await db.saveSeasonPlan(seasonPlan, activeTeam?.id);
      }
      db.deleteAppState(matchSessionKey(activeTeam?.id)).catch(console.error);
      setSaveToast(true);
      setTimeout(() => { setIsEndMatchModalOpen(false); onNavigate('history'); }, 900);
    } catch (err) {
      console.error('Error guardando partido:', err);
      savingLockRef.current = false;
      setIsSaving(false);
    }
  };

  const startMatch = () => {
    const opponentName = setupForm.opponent.trim() || 'Rival Desconocido';
    const newOnField = allAvailable.filter(p => selectedStartersIds.includes(p.id)).map(p => ({ ...p, isCaptain: p.id === captainId }));
    const newBench = allAvailable.filter(p => !selectedStartersIds.includes(p.id)).map(p => ({ ...p, isCaptain: p.id === captainId }));
    setInitialStarters(newOnField);
    setInitialBenchPlayers(newBench);
    setOnField(newOnField);
    setAvailableBench(newBench);
    setMatchConfig({ opponent: opponentName, type: setupForm.type, myTeamName: setupForm.myTeamName, condition: setupForm.condition, halfDuration: setupForm.halfDuration || 45 });
    setStartTime(Date.now());
    setIsRunning(true);
  };

  const handleExitSetup = () => {
    if (onCancel) onCancel();
    else onNavigate('match');
  };

  return {
    activeTeam, statMetrics: statMetrics || {}, allAvailable, allPlayers: [...onField, ...availableBench],
    onField, availableBench, isRunning, displayTime, period, score, events, teamStats, matchConfig,
    setupForm, setSetupForm, selectedStartersIds, setSelectedStartersIds, captainId, setCaptainId,
    pendingEvent, teamSelectEvent, subStep, goalFlow, ownGoalModal, setOwnGoalModal,
    isEndMatchModalOpen, setIsEndMatchModalOpen, isSaving, saveToast,
    isMetricsModalOpen, setIsMetricsModalOpen, showTacticalBoardModal, setShowTacticalBoardModal,
    toggleTimer, handleEventSelect, handleSelectTeamForAction, cancelEvent,
    assignGoalScorer, handleGoalQuestion, assignGoalAssister, handleOwnGoalFavor, handleOwnGoalContra,
    handleRivalGoal, assignEventToPlayer, handleDeleteEvent, handleAddNote, handlePeriodTransition,
    confirmEndMatch, adjustTeamStat, updatePossession, startMatch, handleExitSetup,
  };
}
