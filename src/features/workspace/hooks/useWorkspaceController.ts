import { useCallback, useEffect, useState } from 'react';
import {
  getSavedWorkspaceMode,
  saveWorkspaceMode,
  type WorkspaceMode,
} from '../../../infrastructure/repositories/workspacePreferenceRepository';
import {
  COACH_ONLY_VIEWS,
  COORDINATOR_ONLY_VIEWS,
  type AppView,
} from '../domain/workspaceTypes';

interface UseWorkspaceControllerParams {
  isCoordinator: boolean;
  membershipLoading: boolean;
  ownTeamsCount: number;
  teamsLoaded: boolean;
}

export function useWorkspaceController({
  isCoordinator,
  membershipLoading,
  ownTeamsCount,
  teamsLoaded,
}: UseWorkspaceControllerParams) {
  const [preferredMode, setPreferredMode] = useState<WorkspaceMode>(() => getSavedWorkspaceMode() || 'coach');
  const [activeView, setActiveView] = useState<AppView>('home');

  const isDualProfile = isCoordinator && ownTeamsCount > 0;
  const isPureCoordinator = isCoordinator && teamsLoaded && ownTeamsCount === 0;

  let workspaceMode: WorkspaceMode = 'coach';
  if (!isCoordinator) {
    workspaceMode = 'coach';
  } else if (isPureCoordinator) {
    workspaceMode = 'coordinator';
  } else if (isDualProfile) {
    workspaceMode = preferredMode;
  } else if (!membershipLoading && !teamsLoaded) {
    workspaceMode = preferredMode;
  }

  // Garantiza que nunca quede una vista huérfana incompatible con el espacio activo.
  useEffect(() => {
    if (membershipLoading || !teamsLoaded) return;
    setActiveView(prev => {
      if (workspaceMode === 'coordinator' && COACH_ONLY_VIEWS.has(prev)) {
        return 'coord-overview';
      }
      if (workspaceMode === 'coach' && COORDINATOR_ONLY_VIEWS.has(prev)) {
        return 'home';
      }
      return prev;
    });
  }, [workspaceMode, membershipLoading, teamsLoaded]);

  const switchWorkspaceMode = useCallback(
    (nextMode: WorkspaceMode) => {
      if (!isCoordinator) return;
      if (nextMode === 'coach' && ownTeamsCount === 0) return;
      setPreferredMode(nextMode);
      saveWorkspaceMode(nextMode);
      setActiveView(prev => {
        if (nextMode === 'coordinator') {
          return prev === 'tactics' || prev === 'settings' || !COACH_ONLY_VIEWS.has(prev)
            ? (COACH_ONLY_VIEWS.has(prev) ? 'coord-overview' : prev)
            : 'coord-overview';
        }
        return COORDINATOR_ONLY_VIEWS.has(prev) ? 'home' : prev;
      });
    },
    [isCoordinator, ownTeamsCount]
  );

  return {
    workspaceMode,
    canSwitchWorkspace: isDualProfile,
    isPureCoordinator,
    activeView,
    setActiveView,
    switchWorkspaceMode,
  };
}
