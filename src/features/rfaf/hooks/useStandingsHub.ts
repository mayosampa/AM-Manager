import { useCallback, useEffect, useState } from 'react';
import { FedMatchDayItem, MatchRecord } from '../../../types';
import { useTeam } from '../../../context/TeamContext';
import { db } from '../../../services/db';
import {
  deduplicateStandingsRows,
  enrichStandingsWithGroupMatches,
  findStandingForClub,
  loadGroupMatches,
  syncAllCompetitionData,
} from '../../../services/rfafConnectorService';
import {
  DEFAULT_STANDINGS_ZONES,
  normalizeZones,
  StandingsZoneConfig,
} from '../services/leagueProjectionService';

export interface StandingsSyncBanner {
  tone: 'success' | 'error';
  message: string;
  upstreamStatus?: number | null;
  reason?: string | null;
}

export function useStandingsHub() {
  const { activeTeam, teamSettings, updateTeamSettings } = useTeam();
  const [seasonPlan, setSeasonPlan] = useState<Record<string, any>>({});
  const [groupMatches, setGroupMatches] = useState<FedMatchDayItem[]>([]);
  const [teamMatches, setTeamMatches] = useState<MatchRecord[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [toast, setToast] = useState<StandingsSyncBanner | null>(null);

  const rfafLink = teamSettings?.rfafLink;
  const officialLink = teamSettings?.officialCompetitionLink;
  const rawStandings = deduplicateStandingsRows(rfafLink?.standings);
  const standings =
    groupMatches.length > 0
      ? enrichStandingsWithGroupMatches(rawStandings, groupMatches)
      : rawStandings;
  const myClubName =
    officialLink?.officialTeamName || rfafLink?.clubRfaf || activeTeam?.name || '';
  const compName =
    officialLink?.competitionName || rfafLink?.competicion || '2ª Andaluza Sénior (Málaga)';
  const groupName = officialLink?.groupName || rfafLink?.grupo || 'Grupo 2';
  const lastUpdated =
    officialLink?.lastSyncedAt || rfafLink?.lastStandingsSyncAt || rfafLink?.lastSyncAt;
  const myRow = findStandingForClub(standings, myClubName);
  const zones = normalizeZones(teamSettings?.standingsZones || DEFAULT_STANDINGS_ZONES);

  const loadCompetitionContext = useCallback(async () => {
    if (!activeTeam?.id) return;
    try {
      const [plan, gMatches, history] = await Promise.all([
        db.getSeasonPlan(activeTeam.id),
        loadGroupMatches(activeTeam.id),
        db.getMatches(activeTeam.id).catch(() => [] as MatchRecord[]),
      ]);
      setSeasonPlan(plan || {});
      setGroupMatches(gMatches || []);
      setTeamMatches(history || []);
    } catch {
      // ignore read errors
    }
  }, [activeTeam?.id]);

  useEffect(() => {
    void loadCompetitionContext();
  }, [loadCompetitionContext]);

  const handleSaveZones = async (nextZones: StandingsZoneConfig) => {
    await updateTeamSettings({ standingsZones: nextZones });
    setToast({
      tone: 'success',
      message: 'Zonas de clasificación actualizadas para este equipo.',
    });
  };

  const handleQuickRefresh = async () => {
    if (!activeTeam) return;
    setSyncing(true);
    setToast(null);
    try {
      const sel = officialLink || {
        codTemporada: '22',
        codCompeticion: '48465922',
        codGrupo: '48901352',
        officialTeamName: myClubName || activeTeam.name,
        competitionName: compName,
        groupName,
      };
      const res = await syncAllCompetitionData({
        teamId: activeTeam.id,
        codTemporada: sel.codTemporada,
        codCompeticion: sel.codCompeticion,
        codGrupo: sel.codGrupo,
        codigoEquipo: sel.codigoEquipo,
        officialTeamName: sel.officialTeamName || activeTeam.name,
        competitionName: sel.competitionName || compName,
        groupName: sel.groupName || groupName,
        homeStadium: activeTeam.homeStadium || teamSettings?.homeStadium,
      });
      const cleanRows = deduplicateStandingsRows(res.standings);
      const nowIso = new Date().toISOString();
      await updateTeamSettings({
        rfafLink: {
          ...(rfafLink || {}),
          clubRfaf: sel.officialTeamName || activeTeam.name,
          competicion: sel.competitionName || compName,
          grupo: sel.groupName || groupName,
          competitionUrl: res.jornadaUrl,
          standings: cleanRows.length > 0 ? cleanRows : rawStandings,
          lastSyncAt: nowIso,
          lastCalendarSyncAt: nowIso,
          lastStandingsSyncAt: nowIso,
        },
        officialCompetitionLink: {
          ...sel,
          codigoEquipo: res.resolvedCodigoEquipo || sel.codigoEquipo,
          lastSyncedAt: nowIso,
        },
      });
      await loadCompetitionContext();
      setToast({
        tone: 'success',
        message: `${res.allGroupMatches?.length || res.matches.length} partidos oficiales y clasificación de ${cleanRows.length} clubes actualizados.`,
      });
    } catch (err: any) {
      setToast({
        tone: 'error',
        message: err?.message || 'No se pudo actualizar en este momento.',
        upstreamStatus: typeof err?.upstreamStatus === 'number' ? err.upstreamStatus : null,
        reason: typeof err?.reason === 'string' ? err.reason : null,
      });
    } finally {
      setSyncing(false);
    }
  };

  return {
    activeTeam,
    seasonPlan,
    groupMatches,
    teamMatches,
    standings,
    myClubName,
    compName,
    groupName,
    lastUpdated,
    myRow,
    zones,
    syncing,
    toast,
    dismissToast: () => setToast(null),
    loadCompetitionContext,
    handleSaveZones,
    handleQuickRefresh,
  };
}
