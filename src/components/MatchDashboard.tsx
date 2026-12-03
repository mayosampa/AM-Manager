import React, { useState, useEffect, useMemo, Suspense } from 'react';
import { Play, Calendar, Users, Zap, Clock, ShieldAlert, ShieldCheck, ClipboardEdit, Search, ArrowUpRight, Loader2, Lock, AlertTriangle, ExternalLink } from 'lucide-react';
import { MOCK_PLAYERS } from '../data/players';
import { Player } from '../types';
import { useTeam } from '../context/TeamContext';
import { db, matchSessionKey } from '../services/db';
import { cacheService } from '../services/cacheService';
import { getPendingScheduledMatches, reconcileSeasonPlanWithHistory } from '../services/matchSync';
import { isCallable } from '../features/squad/domain/availability';
import { RivalScoutingModal } from '../features/rivals/components/RivalScoutingModal';
import { computeHeadToHead } from '../features/rivals/services/rivalsService';
import { RfafStandingsWidget } from '../features/rfaf/components/RfafStandingsWidget';
import { RfafSyncModal } from '../features/rfaf/components/RfafSyncModal';
import { formatSpanishShortDate } from '../shared/utils/dateFormatters';
import { sanitizeExternalHttpsUrl } from '../shared/utils/urlSanitizer';

const LiveMatch = React.lazy(() => import('./LiveMatch').then(m => ({ default: m.LiveMatch })));
const ManualMatchEntry = React.lazy(() => import('./ManualMatchEntry').then(m => ({ default: m.ManualMatchEntry })));
const PreMatch = React.lazy(() => import('./PreMatch').then(m => ({ default: m.PreMatch })));

type MatchPhase = 'hub' | 'callup' | 'live' | 'manual';

interface MatchDashboardProps {
  onNavigate?: (view: any) => void;
}

export function MatchDashboard({ onNavigate }: MatchDashboardProps) {
  const [phase, setPhase] = useState<MatchPhase>('hub');
  const { activeTeam, updateTeam, teamSettings } = useTeam();

  const basePlayers = useMemo(
    () => (activeTeam ? activeTeam.players.filter(isCallable) : MOCK_PLAYERS.filter(isCallable)),
    [activeTeam]
  );

  const suspendedPlayers = useMemo(
    () => (activeTeam?.players || []).filter(p => p && p.isActive !== false && p.isSuspended),
    [activeTeam?.players]
  );

  const [availablePlayers, setAvailablePlayers] = useState<Player[]>(basePlayers);
  const [squad, setSquad] = useState<Player[]>([]);
  const [selectedMatchKey, setSelectedMatchKey] = useState<string | null>(null);

  // Instant SWR cache hydration (0ms UI latency)
  const [rawPlan, setRawPlan] = useState<Record<string, any>>(() =>
    cacheService.get<Record<string, any>>(activeTeam?.id ? `plan_${activeTeam.id}` : 'global_plan', {})
  );
  const [savedMatchesList, setSavedMatchesList] = useState<any[]>(() =>
    activeTeam?.id ? cacheService.get<any[]>(`matches_${activeTeam.id}`, []) : []
  );

  const [scoutingModal, setScoutingModal] = useState<{ open: boolean; rivalName?: string }>({ open: false });
  const [rfafModal, setRfafModal] = useState<{ open: boolean; tab?: 'calendar' | 'standings' }>({ open: false });
  const [isAdHoc, setIsAdHoc] = useState(false);

  // Background fetch to sync with Supabase and heal plan if needed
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
      } catch (e) {}

      if (!isMounted) return;

      setSavedMatchesList(savedMatches || []);

      const { plan: reconciledPlan, changed: planNeedsHealing } = reconcileSeasonPlanWithHistory(
        plan || {},
        savedMatches || [],
        activeTeam?.id
      );

      setRawPlan(reconciledPlan || {});

      if (planNeedsHealing) {
        db.saveSeasonPlan(reconciledPlan, activeTeam?.id).catch(console.error);
      }
    };

    loadMatches();
    return () => { isMounted = false; };
  }, [phase, activeTeam?.id]);

  // Todos los partidos no jugados (pasados pendientes de registrar + próximos), ordenados cronológicamente
  const allUnplayed = useMemo(
    () => getPendingScheduledMatches(rawPlan || {}, savedMatchesList || [], activeTeam?.id),
    [rawPlan, savedMatchesList, activeTeam?.id]
  );

  const pastUnplayed = useMemo(() => allUnplayed.filter(m => m.isPast), [allUnplayed]);
  const recentPastUnplayed = useMemo(() => allUnplayed.filter(m => m.isRecentPast), [allUnplayed]);
  const futureUnplayed = useMemo(() => allUnplayed.filter(m => !m.isPast), [allUnplayed]);

  // Selección inteligente por defecto:
  // 1) Si hay un partido reciente de los últimos 7 días sin registrar, seleccionarlo por defecto.
  // 2) En caso contrario, el próximo partido futuro (o el primero pendiente si solo quedan antiguos).
  const defaultPendingMatch = useMemo(() => {
    if (recentPastUnplayed.length > 0) {
      return recentPastUnplayed[recentPastUnplayed.length - 1];
    }
    return futureUnplayed[0] || allUnplayed[0] || null;
  }, [recentPastUnplayed, futureUnplayed, allUnplayed]);

  const upcomingMatch = useMemo(() => {
    if (selectedMatchKey) {
      const preserved = allUnplayed.find(m => (m.planKey || m.date) === selectedMatchKey);
      if (preserved) return preserved;
    }
    return defaultPendingMatch;
  }, [allUnplayed, selectedMatchKey, defaultPendingMatch]);

  // Memoized Head-to-Head calculations
  const upcomingRivalName = upcomingMatch?.opponent || upcomingMatch?.matchDetails?.opponent || '';
  const upcomingH2H = useMemo(() => {
    if (!upcomingRivalName || savedMatchesList.length === 0) return null;
    return computeHeadToHead(upcomingRivalName, savedMatchesList);
  }, [upcomingRivalName, savedMatchesList]);

  // Si venimos desde el Planificador al pinchar un Partido (am_selected_match_date), preseleccionarlo
  useEffect(() => {
    try {
      const requestedDate = sessionStorage.getItem('am_selected_match_date');
      if (requestedDate && allUnplayed.length > 0) {
        sessionStorage.removeItem('am_selected_match_date');
        const found = allUnplayed.find(
          m => m.date === requestedDate || m.planKey === requestedDate || String(m.planKey || '').endsWith(requestedDate)
        );
        if (found) {
          setSelectedMatchKey(found.planKey || found.date);
        }
      }
    } catch {
      // ignore
    }
  }, [allUnplayed]);

  useEffect(() => {
    if (phase === 'callup') {
      let callupIds: string[] = [];
      if (!isAdHoc && upcomingMatch) {
        callupIds = Array.isArray(upcomingMatch.calledUpPlayers)
          ? upcomingMatch.calledUpPlayers
          : basePlayers.map(p => p.id);
      } else if (isAdHoc && Array.isArray(activeTeam?.activeCallUp) && activeTeam.activeCallUp.length > 0) {
        callupIds = activeTeam.activeCallUp;
      } else {
        callupIds = basePlayers.map(p => p.id);
      }

      const calledUp = basePlayers.filter(p => callupIds.includes(p.id));
      const notCalledUp = basePlayers.filter(p => !callupIds.includes(p.id));
      setSquad(calledUp);
      setAvailablePlayers(notCalledUp);
    }
  }, [phase, isAdHoc, upcomingMatch, basePlayers, activeTeam?.activeCallUp]);

  const startLiveMatch = (adHoc: boolean) => {
    setIsAdHoc(adHoc);
    if (!adHoc && upcomingMatch) {
      const callupIds = upcomingMatch.calledUpPlayers || [];
      const calledUp =
        callupIds.length > 0 ? basePlayers.filter(p => callupIds.includes(p.id)) : basePlayers;
      setSquad(calledUp);
      setAvailablePlayers(basePlayers.filter(p => !calledUp.map((x: Player) => x.id).includes(p.id)));
    }
    setPhase('live');
  };

  const [hasActiveSession, setHasActiveSession] = useState(false);
  useEffect(() => {
    db.getAppState(matchSessionKey(activeTeam?.id))
      .then(data => {
        if (data && data.matchConfig) setHasActiveSession(true);
        else setHasActiveSession(false);
      })
      .catch(() => {
        setHasActiveSession(false);
      });
  }, [phase, activeTeam?.id]);

  if (hasActiveSession && phase === 'hub') {
    return (
      <div className="flex flex-col max-w-md mx-auto w-full justify-center items-center h-[70vh]">
        <div className="bg-[#0A0A0A] border border-[#262626] rounded-lg p-6 w-full text-center">
          <div className="w-10 h-10 rounded-md bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mx-auto mb-4">
            <ShieldAlert className="w-5 h-5 text-amber-400" />
          </div>
          <h2 className="text-[18px] font-semibold text-[#EDEDED] mb-1 tracking-[-0.02em]">Sesión de Partido en Curso</h2>
          <p className="text-[#737373] mb-6 text-[13px]">
            Se ha detectado un partido en directo pausado o pendiente de finalizar.
          </p>
          <div className="space-y-2">
            <button
              onClick={() => {
                setHasActiveSession(false);
                setPhase('live');
              }}
              className="w-full h-9 bg-[#EDEDED] text-[#0A0A0A] font-medium text-[13px] rounded-md hover:bg-white transition-colors cursor-pointer"
            >
              Reanudar Partido en Directo
            </button>
            <button
              onClick={() => {
                if (window.confirm('¿Seguro que deseas descartar este partido? Los datos no guardados se perderán.')) {
                  db.deleteAppState(matchSessionKey(activeTeam?.id));
                  setHasActiveSession(false);
                }
              }}
              className="w-full h-9 text-red-400 font-medium text-[12px] rounded-md border border-[#1F1F1F] hover:bg-red-500/10 transition-colors cursor-pointer"
            >
              Descartar Sesión
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'live') {
    return (
      <Suspense fallback={<div className="flex-1 flex items-center justify-center p-12"><Loader2 className="w-6 h-6 animate-spin text-[#888888]" /></div>}>
        <LiveMatch
          squad={squad}
          bench={[]}
          onNavigate={onNavigate || (() => {})}
          onCancel={() => setPhase('hub')}
          scheduledMatch={!isAdHoc ? upcomingMatch : null}
        />
      </Suspense>
    );
  }

  if (phase === 'manual') {
    return (
      <Suspense fallback={<div className="flex-1 flex items-center justify-center p-12"><Loader2 className="w-6 h-6 animate-spin text-[#888888]" /></div>}>
        <ManualMatchEntry
          activeTeam={activeTeam}
          upcomingMatch={!isAdHoc ? upcomingMatch : null}
          onComplete={() => {
            setSelectedMatchKey(null);
            setPhase('hub');
          }}
          onCancel={() => setPhase('hub')}
        />
      </Suspense>
    );
  }

  if (phase === 'callup') {
    return (
      <Suspense fallback={<div className="flex-1 flex items-center justify-center p-12"><Loader2 className="w-6 h-6 animate-spin text-[#888888]" /></div>}>
        <PreMatch
          key={isAdHoc ? 'adhoc' : upcomingMatch?.planKey || upcomingMatch?.date || 'scheduled'}
          basePlayers={basePlayers}
          upcomingMatch={upcomingMatch}
          isAdHoc={isAdHoc}
          onCancel={() => setPhase('hub')}
          onStartLive={(selectedSquad) => {
            setSquad(selectedSquad);
            setPhase('live');
          }}
          onSaveCallUp={async (squadIds) => {
            if (!isAdHoc && upcomingMatch) {
              const matchKey = upcomingMatch.planKey || upcomingMatch.date;
              const existingDay = rawPlan?.[matchKey] || rawPlan?.[upcomingMatch.date] || upcomingMatch;
              const targetKey = rawPlan?.[matchKey]
                ? matchKey
                : rawPlan?.[upcomingMatch.date]
                ? upcomingMatch.date
                : matchKey;
              const { planKey: _pk, ...cleanDay } = existingDay;
              const updatedDay = {
                ...cleanDay,
                dateString: cleanDay.dateString || upcomingMatch.date,
                calledUpPlayers: squadIds,
                teamId: cleanDay.teamId || activeTeam?.id,
              };
              const updatedPlan = {
                ...(rawPlan || {}),
                [targetKey]: updatedDay,
              };
              setRawPlan(updatedPlan);
              await db.saveSeasonPlan(updatedPlan, activeTeam?.id);
            } else if (isAdHoc && activeTeam && updateTeam) {
              await updateTeam(activeTeam.id, { activeCallUp: squadIds });
            }
          }}
        />
      </Suspense>
    );
  }

  const officialSanctionsUrl = useMemo(() => {
    const baseComp = teamSettings?.rfafLink?.competitionUrl;
    const safeUrl = sanitizeExternalHttpsUrl(baseComp);
    return safeUrl || 'https://www.rfaf.es/pnfg/NPcd/NFG_VisCompeticiones?cod_primaria=1000120';
  }, [teamSettings?.rfafLink?.competitionUrl]);

  // MATCH HUB PHASE
  return (
    <div className="flex flex-col gap-6 max-w-4xl mx-auto w-full pb-20">
      <div className="pb-5 border-b border-[#1F1F1F] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-semibold text-[#EDEDED] tracking-[-0.025em] mb-1">Día de Partido</h1>
          <p className="text-[#737373] text-[13px]">
            Preparación de convocatoria, análisis del rival, cronómetro en directo y registro de actas.
          </p>
        </div>
        {(teamSettings?.rfafLink || suspendedPlayers.length > 0) && (
          <button
            type="button"
            onClick={() => {
              setIsAdHoc(!upcomingMatch);
              setPhase('callup');
            }}
            className="px-3.5 py-2 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/15 border border-emerald-500/30 text-left flex items-center gap-2.5 transition-colors cursor-pointer shrink-0"
          >
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <div className="text-[11px]">
              <div className="font-semibold text-emerald-300">
                Control de Sanciones {teamSettings?.rfafLink?.clubRfaf ? `· ${teamSettings.rfafLink.clubRfaf}` : ''}
              </div>
              <div className="text-[#A1A1AA] text-[11px]">
                {suspendedPlayers.length > 0 ? (
                  <span className="text-red-400 font-semibold font-mono tabular-nums">
                    <Lock className="w-2.5 h-2.5 inline mr-0.5" />
                    {suspendedPlayers.length} sancionado(s) bloqueado(s)
                  </span>
                ) : (
                  <span className="font-mono tabular-nums">0 sancionados</span>
                )}
              </div>
            </div>
          </button>
        )}
      </div>

      <RfafStandingsWidget
        upcomingRivalName={upcomingRivalName}
        onOpenSyncModal={tab => setRfafModal({ open: true, tab })}
        onViewFullStandings={() => onNavigate?.('standings')}
      />

      {upcomingMatch ? (
        <div className="bg-[#0A0A0A] border border-[#1F1F1F] rounded-lg p-4 sm:p-6 overflow-hidden">
          {pastUnplayed.length > 0 && (
            <div className="mb-4 px-3.5 py-3 rounded-lg bg-amber-500/10 border border-amber-500/30 flex flex-col gap-2.5 overflow-hidden">
              <div className="flex items-start gap-2 text-[12px] text-amber-200 min-w-0">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span className="leading-snug min-w-0">
                  Tienes <strong className="font-mono tabular-nums">{pastUnplayed.length}</strong>{' '}
                  {pastUnplayed.length === 1
                    ? 'partido jugado pendiente de registrar estadísticas:'
                    : 'partidos jugados pendientes de registrar estadísticas:'}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2 w-full min-w-0">
                {pastUnplayed.map(pm => {
                  const pmKey = pm.planKey || pm.date;
                  const isCurrent = (upcomingMatch.planKey || upcomingMatch.date) === pmKey;
                  const oppLabel = pm.opponent || pm.matchDetails?.opponent || 'Rival';
                  return (
                    <button
                      key={pmKey}
                      type="button"
                      onClick={() => setSelectedMatchKey(pmKey)}
                      className={`min-h-[28px] max-w-full px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer transition-colors truncate ${
                        isCurrent
                          ? 'bg-amber-500 text-black font-semibold'
                          : 'bg-[#161618] hover:bg-amber-500/20 border border-amber-500/40 text-amber-200'
                      }`}
                      title={`${formatSpanishShortDate(pm.date, true)} · vs ${oppLabel}`}
                    >
                      <span className="font-mono tabular-nums">{formatSpanishShortDate(pm.date)}</span> · vs {oppLabel}
                    </button>
                  );
                })}
                {futureUnplayed.length > 0 && upcomingMatch.isPast && (
                  <button
                    type="button"
                    onClick={() => setSelectedMatchKey(futureUnplayed[0].planKey || futureUnplayed[0].date)}
                    className="min-h-[28px] max-w-full px-2.5 py-1 rounded bg-[#161618] hover:bg-[#222225] border border-[#2E2E32] text-[#EDEDED] font-medium text-[11px] cursor-pointer transition-colors truncate"
                  >
                    Próxima jornada ({formatSpanishShortDate(futureUnplayed[0].date)})
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-5 border-b border-[#171717]">
            <div className="flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full ${upcomingMatch.isPast ? 'bg-amber-500' : 'bg-emerald-500'}`} />
              <span className="text-[11px] font-semibold text-[#A1A1AA] uppercase tracking-wider">
                {upcomingMatch.isPast ? 'Pendiente de Registrar Acta (Jornada Pasada)' : 'Próximo Compromiso Oficial'}
              </span>
            </div>
            {allUnplayed.length >= 1 && (
              <select
                aria-label="Seleccionar compromiso pendiente"
                className="w-full sm:w-auto max-w-full h-8 bg-[#050505] border border-[#262626] text-[#EDEDED] rounded-md px-3 text-[12px] font-medium focus:outline-none focus:border-[#525252] cursor-pointer"
                value={upcomingMatch.planKey || upcomingMatch.date}
                onChange={(e) => {
                  setSelectedMatchKey(e.target.value);
                }}
              >
                {pastUnplayed.length > 0 && (
                  <optgroup label="Pendientes de Registrar Acta (Jornadas Pasadas)">
                    {pastUnplayed.map(m => (
                      <option key={m.planKey || m.date} value={m.planKey || m.date}>
                        {formatSpanishShortDate(m.date, true)} · vs {m.opponent || m.matchDetails?.opponent || 'Rival'}
                        {m.score || m.matchDetails?.score ? ` (${m.score || m.matchDetails?.score})` : ''}
                      </option>
                    ))}
                  </optgroup>
                )}
                {futureUnplayed.length > 0 && (
                  <optgroup label="Próximas Jornadas">
                    {futureUnplayed.map(m => (
                      <option key={m.planKey || m.date} value={m.planKey || m.date}>
                        {formatSpanishShortDate(m.date, true)} · vs {m.opponent || m.matchDetails?.opponent || 'Rival'}
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
            )}
          </div>

          <h2 className="text-[24px] sm:text-[30px] font-semibold text-[#EDEDED] tracking-[-0.03em] mb-3">
            vs {upcomingMatch.opponent || upcomingMatch.matchDetails?.opponent || 'Rival'}
          </h2>

          <div className="flex flex-wrap items-center gap-2 text-[#888888] text-[12px] mb-6">
            <span className="flex items-center gap-1.5 px-2.5 py-1 bg-[#111111] rounded border border-[#222222] text-[#EDEDED] font-medium">
              <Clock className="w-3.5 h-3.5 text-[#737373]" /> {formatSpanishShortDate(upcomingMatch.date, true)}
            </span>
            <span className="px-2.5 py-1 bg-[#111111] rounded border border-[#222222]">
              {upcomingMatch.location === 'home'
                ? 'Local'
                : upcomingMatch.matchDetails?.isHome
                ? 'Local'
                : 'Visitante'}
            </span>
            <span className="px-2.5 py-1 bg-[#111111] rounded border border-[#222222]">
              {upcomingMatch.matchDetails?.competition || 'Competición Oficial'}
            </span>
            {upcomingH2H && upcomingH2H.played > 0 && (
              <span className="px-2.5 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 rounded font-mono tabular-nums text-[11px]">
                H2H ({upcomingH2H.played} PJ): {upcomingH2H.wins}V · {upcomingH2H.draws}E · {upcomingH2H.losses}D
              </span>
            )}
            <a
              href={officialSanctionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-[#262626] bg-[#111111] hover:bg-[#1A1A1A] text-[#A1A1AA] hover:text-[#EDEDED] text-[11.5px] font-medium transition-colors"
              title="Abrir web oficial de competición y sanciones de la RFAF en nueva pestaña"
            >
              <span>Sanciones oficiales RFAF</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:flex-row gap-2.5 pt-2">
            <button
              onClick={() => {
                setIsAdHoc(false);
                setPhase('callup');
              }}
              className="w-full lg:w-auto h-9 flex items-center justify-center gap-2 bg-[#111111] text-[#EDEDED] font-medium px-4 rounded-md border border-[#262626] hover:bg-[#1A1A1A] hover:border-[#3A3A3A] transition-colors text-[12px] cursor-pointer"
            >
              <Users className="w-3.5 h-3.5 text-[#888888]" />
              Convocatoria
              {upcomingMatch.calledUpPlayers && (
                <span className="ml-1 font-mono bg-[#EDEDED] text-[#0A0A0A] text-[10px] font-semibold px-1.5 py-0.5 rounded">
                  {upcomingMatch.calledUpPlayers.length}
                </span>
              )}
            </button>

            <button
              onClick={() => {
                setIsAdHoc(false);
                setPhase('manual');
              }}
              className="w-full lg:w-auto h-9 flex items-center justify-center gap-2 bg-[#111111] text-[#EDEDED] font-medium px-4 rounded-md border border-[#262626] hover:bg-[#1A1A1A] hover:border-[#3A3A3A] transition-colors text-[12px] cursor-pointer"
            >
              <ClipboardEdit className="w-3.5 h-3.5 text-[#888888]" />
              Registrar Acta Manual
            </button>

            <button
              onClick={() =>
                setScoutingModal({
                  open: true,
                  rivalName: upcomingMatch.opponent || upcomingMatch.matchDetails?.opponent || '',
                })
              }
              className="w-full lg:w-auto h-9 flex items-center justify-center gap-2 bg-[#111111] text-[#EDEDED] font-medium px-4 rounded-md border border-[#262626] hover:bg-[#1A1A1A] hover:border-[#3A3A3A] transition-colors text-[12px] cursor-pointer"
            >
              <Search className="w-3.5 h-3.5 text-[#888888]" />
              Informe Scouting Rival
            </button>

            <button
              onClick={() => startLiveMatch(false)}
              className="w-full lg:w-auto h-9 flex items-center justify-center gap-2 bg-[#EDEDED] text-[#0A0A0A] font-medium px-5 rounded-md hover:bg-white transition-colors text-[13px] lg:ml-auto cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              Iniciar Partido en Directo
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-[#0A0A0A] border border-[#1F1F1F] rounded-lg p-10 text-center flex flex-col items-center justify-center">
          <div className="w-10 h-10 rounded-md bg-[#111111] border border-[#262626] flex items-center justify-center mb-3">
            <Calendar className="w-4 h-4 text-[#737373]" />
          </div>
          <h2 className="text-[15px] font-medium text-[#EDEDED] mb-1">Sin partidos pendientes en el calendario</h2>
          <p className="text-[#737373] text-[12px] max-w-md">
            Programa tu próximo encuentro en el Planificador de Sesiones o inicia un partido rápido a continuación.
          </p>
        </div>
      )}

      {/* Acciones Secundarias */}
      <div>
        <h3 className="text-[#737373] font-medium uppercase tracking-[0.06em] text-[11px] mb-3">
          Operaciones Manuales y Amistosos
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            onClick={() => {
              setIsAdHoc(true);
              setPhase('callup');
            }}
            className="flex items-start justify-between bg-[#0A0A0A] border border-[#1F1F1F] p-4 rounded-lg hover:border-[#3A3A3A] hover:bg-[#0D0D0D] transition-colors group text-left cursor-pointer"
          >
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-md bg-[#111111] border border-[#262626] flex items-center justify-center shrink-0 mt-0.5">
                <Zap className="w-4 h-4 text-[#A1A1AA] group-hover:text-[#EDEDED]" />
              </div>
              <div>
                <h4 className="text-[#EDEDED] font-medium text-[14px]">Partido Rápido / Amistoso</h4>
                <p className="text-[#737373] text-[12px] mt-0.5 leading-relaxed">
                  Configura convocatoria y lanza el cronómetro en vivo sin cita previa en calendario.
                </p>
              </div>
            </div>
            <ArrowUpRight className="w-4 h-4 text-[#525252] group-hover:text-[#EDEDED] shrink-0 transition-colors" />
          </button>

          <button
            onClick={() => {
              setIsAdHoc(true);
              setPhase('manual');
            }}
            className="flex items-start justify-between bg-[#0A0A0A] border border-[#1F1F1F] p-4 rounded-lg hover:border-[#3A3A3A] hover:bg-[#0D0D0D] transition-colors group text-left cursor-pointer"
          >
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-md bg-[#111111] border border-[#262626] flex items-center justify-center shrink-0 mt-0.5">
                <ClipboardEdit className="w-4 h-4 text-[#A1A1AA] group-hover:text-[#EDEDED]" />
              </div>
              <div>
                <h4 className="text-[#EDEDED] font-medium text-[14px]">Registrar Acta Finalizada</h4>
                <p className="text-[#737373] text-[12px] mt-0.5 leading-relaxed">
                  Introduce marcador, minutos, eventos y estadísticas de un partido ya disputado.
                </p>
              </div>
            </div>
            <ArrowUpRight className="w-4 h-4 text-[#525252] group-hover:text-[#EDEDED] shrink-0 transition-colors" />
          </button>
        </div>
      </div>

      <RivalScoutingModal
        isOpen={scoutingModal.open}
        onClose={() => setScoutingModal({ open: false })}
        teamId={activeTeam?.id}
        teamName={activeTeam?.name}
        initialRivalName={scoutingModal.rivalName}
        matches={savedMatchesList}
      />

      <RfafSyncModal
        isOpen={rfafModal.open}
        onClose={() => setRfafModal({ open: false })}
        initialTab={rfafModal.tab || 'calendar'}
        onCalendarUpdated={() => {
          db.getSeasonPlan(activeTeam?.id)
            .then(plan => setRawPlan(plan || {}))
            .catch(console.error);
        }}
      />
    </div>
  );
}
