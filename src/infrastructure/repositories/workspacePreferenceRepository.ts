export type WorkspaceMode = 'coach' | 'coordinator';

const WORKSPACE_MODE_KEY = 'am_workspace_mode';

export function getSavedWorkspaceMode(): WorkspaceMode | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(WORKSPACE_MODE_KEY);
    return raw === 'coach' || raw === 'coordinator' ? raw : null;
  } catch {
    return null;
  }
}

export function saveWorkspaceMode(mode: WorkspaceMode): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(WORKSPACE_MODE_KEY, mode);
  } catch {
    // Ignorar en entornos sin almacenamiento persistente
  }
}
