import React, { createContext, useContext, useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { Team, Player, Fine, StatMetricsConfig, DEFAULT_STAT_METRICS } from '../types';
import { db } from '../services/db';
import { supabase } from '../services/supabase';
import { cacheService } from '../services/cacheService';
import { purgeLocalSensitiveCaches } from '../services/authSession';
import { syncUserProfileFromAuthUser } from '../services/userProfileService';
import {
  buildTeamId, DEFAULT_CATEGORIES, DEFAULT_SETTINGS, loadMergedTeamSettings,
  loadOwnTeamsForCurrentUser, localMetricsKey, readLocalStatMetrics, settingsKey,
  splitTeamUpdatesAndSettings, type TeamSettings,
} from './teamContextHelpers';

export { DEFAULT_CATEGORIES, readLocalStatMetrics, type TeamSettings };

interface TeamContextType {
  teams: Team[];
  teamsLoaded: boolean;
  activeTeamId: string;
  activeTeam: Team | undefined;
  createTeam: (name: string, modality: 'F7' | 'F11') => Promise<void>;
  selectTeam: (id: string) => void;
  updateTeamPlayers: (players: Player[]) => Promise<void>;
  updateTeamCallUp: (playerIds: string[]) => Promise<void>;
  updateTeamFines: (fines: Fine[]) => Promise<void>;
  updateTeam: (id: string, updates: Partial<Team>) => Promise<void>;
  deleteTeam: (id: string) => Promise<void>;
  customCategories: string[];
  updateCustomCategories: (cats: string[]) => Promise<void>;
  teamSettings: TeamSettings;
  updateTeamSettings: (settings: Partial<TeamSettings>) => Promise<void>;
  statMetrics: StatMetricsConfig;
  updateStatMetrics: (patch: Partial<StatMetricsConfig>) => Promise<void>;
  syncError: string | null;
  clearSyncError: () => void;
}

const TeamContext = createContext<TeamContextType | undefined>(undefined);
interface LoadedSettings { teamId: string; settings: TeamSettings }

export function TeamProvider({ children }: { children: React.ReactNode }) {
  const initialTeams = useMemo(() => cacheService.get<Team[]>('teams', []), []);
  const [teams, setTeamsState] = useState<Team[]>(initialTeams);
  const [teamsLoaded, setTeamsLoaded] = useState(false);
  const teamsRef = useRef<Team[]>(initialTeams);
  const [activeTeamId, setActiveTeamId] = useState<string>(() => initialTeams[0]?.id || '');
  const [settingsState, setSettingsState] = useState<LoadedSettings | null>(() => {
    if (!initialTeams[0]?.id) return null;
    const cached = cacheService.get<TeamSettings | null>(`app_state_${settingsKey(initialTeams[0].id)}`, null);
    return cached ? { teamId: initialTeams[0].id, settings: cached } : null;
  });
  const settingsRef = useRef<LoadedSettings | null>(settingsState);
  const [syncError, setSyncError] = useState<string | null>(null);
  const loadedUserIdRef = useRef<string | null>(null);

  const commitTeams = useCallback((next: Team[]) => { teamsRef.current = next; setTeamsState(next); }, []);
  const commitSettings = useCallback((next: LoadedSettings | null) => { settingsRef.current = next; setSettingsState(next); }, []);
  const reportError = useCallback((message: string, error: unknown) => { console.error(message, error); setSyncError(message); }, []);
  const clearSyncError = useCallback(() => setSyncError(null), []);

  useEffect(() => {
    async function loadTeams() {
      try {
        const { ownTeams } = await loadOwnTeamsForCurrentUser();
        commitTeams(ownTeams);
        setActiveTeamId(prev => (ownTeams.some(t => t.id === prev) ? prev : ownTeams[0]?.id || ''));
        setTeamsLoaded(true);
      } catch (e) {
        loadedUserIdRef.current = null;
        setTeamsLoaded(true);
        reportError('No se pudieron cargar los equipos desde Supabase.', e);
      }
    }
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      const userId = session?.user?.id ?? null;
      if (!userId) {
        loadedUserIdRef.current = null;
        void purgeLocalSensitiveCaches();
        commitTeams([]); commitSettings(null); setActiveTeamId(''); setTeamsLoaded(false);
        return;
      }
      if (loadedUserIdRef.current === userId) return;
      loadedUserIdRef.current = userId;
      setTimeout(() => { void loadTeams(); void syncUserProfileFromAuthUser(session?.user); }, 0);
    });
    return () => subscription.unsubscribe();
  }, [commitTeams, commitSettings, reportError]);

  useEffect(() => {
    if (!activeTeamId) return;
    let cancelled = false;
    loadMergedTeamSettings(activeTeamId)
      .then(merged => { if (!cancelled) commitSettings({ teamId: activeTeamId, settings: merged }); })
      .catch(e => { if (!cancelled) reportError('No se pudieron cargar los ajustes del equipo.', e); });
    return () => { cancelled = true; };
  }, [activeTeamId, commitSettings, reportError]);

  const writeSettings = async (teamId: string, patch: Partial<TeamSettings>) => {
    const loaded = settingsRef.current;
    const current = loaded && loaded.teamId === teamId
      ? loaded.settings
      : await db.getAppState(settingsKey(teamId)).then(s => ({ ...DEFAULT_SETTINGS, ...(s || {}) }));
    const next: TeamSettings = { ...current, ...patch };
    const isLoadedTeam = settingsRef.current?.teamId === teamId || teamId === activeTeamId;
    if (isLoadedTeam) commitSettings({ teamId, settings: next });
    try { await db.saveAppState(settingsKey(teamId), next); } catch (e) {
      if (isLoadedTeam) commitSettings({ teamId, settings: current });
      reportError('No se pudieron guardar los ajustes del equipo. Los cambios no se han guardado.', e);
      throw e;
    }
  };

  const persistTeam = async (teamId: string, mutate: (team: Team) => Team) => {
    const current = teamsRef.current.find(t => t.id === teamId);
    if (!current) return;
    const next = mutate(current);
    commitTeams(teamsRef.current.map(t => (t.id === teamId ? next : t)));
    try { await db.saveTeam(next); } catch (e) {
      commitTeams(teamsRef.current.map(t => (t.id === teamId ? current : t)));
      reportError('No se pudieron guardar los cambios del equipo. Los cambios no se han guardado.', e);
      throw e;
    }
  };

  const createTeam = async (name: string, modality: 'F7' | 'F11') => {
    const newTeam: Team = { id: buildTeamId(), name, modality, ownerUserId: loadedUserIdRef.current || undefined, players: [] };
    try { await db.saveTeam(newTeam); } catch (e) { reportError('No se pudo crear el equipo.', e); throw e; }
    commitTeams([...teamsRef.current, newTeam]);
    setActiveTeamId(newTeam.id);
  };

  const updateTeam = async (id: string, updates: Partial<Team>) => {
    const { teamPatch, settingsPatch } = splitTeamUpdatesAndSettings(updates);
    if (Object.keys(teamPatch).length > 0) await persistTeam(id, t => ({ ...t, ...teamPatch, id: t.id }));
    if (Object.keys(settingsPatch).length > 0) await writeSettings(id, settingsPatch);
  };

  const deleteTeam = async (id: string) => {
    try { await db.deleteTeam(id); } catch (e) { reportError('No se pudo eliminar el equipo.', e); throw e; }
    const remaining = teamsRef.current.filter(t => t.id !== id);
    commitTeams(remaining);
    if (activeTeamId === id) setActiveTeamId(remaining.length > 0 ? remaining[0].id : '');
  };

  const teamSettings = settingsState && settingsState.teamId === activeTeamId ? settingsState.settings : DEFAULT_SETTINGS;
  const statMetrics = useMemo<StatMetricsConfig>(
    () => ({ ...DEFAULT_STAT_METRICS, ...readLocalStatMetrics(activeTeamId), ...(teamSettings.statMetrics || {}) }),
    [activeTeamId, teamSettings.statMetrics]
  );

  const updateStatMetrics = async (patch: Partial<StatMetricsConfig>) => {
    if (!activeTeamId) return;
    const next: StatMetricsConfig = { ...statMetrics, ...patch };
    cacheService.set(localMetricsKey(activeTeamId), next);
    await writeSettings(activeTeamId, { statMetrics: next });
  };

  const customCategories = teamSettings.exerciseCategories?.length ? teamSettings.exerciseCategories : DEFAULT_CATEGORIES;
  const activeTeam = useMemo<Team | undefined>(() => {
    const base = teams.find(t => t.id === activeTeamId);
    if (!base) return undefined;
    return {
      ...base, crestUrl: teamSettings.crestUrl || undefined, defaultFormation: teamSettings.defaultFormation,
      homeStadium: teamSettings.homeStadium, whatsappTemplate: teamSettings.whatsappTemplate, exerciseCategories: customCategories,
    };
  }, [teams, activeTeamId, teamSettings, customCategories]);

  return (
    <TeamContext.Provider value={{
      teams, teamsLoaded, activeTeamId, activeTeam, createTeam,
      selectTeam: id => { if (teamsRef.current.find(t => t.id === id)) setActiveTeamId(id); },
      updateTeamPlayers: players => persistTeam(activeTeamId, t => ({ ...t, players })),
      updateTeamCallUp: playerIds => persistTeam(activeTeamId, t => ({ ...t, activeCallUp: playerIds })),
      updateTeamFines: fines => persistTeam(activeTeamId, t => ({ ...t, fines })),
      updateTeam, deleteTeam, customCategories,
      updateCustomCategories: cats => activeTeamId ? writeSettings(activeTeamId, { exerciseCategories: cats }) : Promise.resolve(),
      teamSettings, updateTeamSettings: s => activeTeamId ? writeSettings(activeTeamId, s) : Promise.resolve(),
      statMetrics, updateStatMetrics, syncError, clearSyncError,
    }}>
      {children}
    </TeamContext.Provider>
  );
}

export function useTeam() {
  const context = useContext(TeamContext);
  if (context === undefined) throw new Error('useTeam must be used within a TeamProvider');
  return context;
}
