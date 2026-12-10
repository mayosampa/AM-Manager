import React from 'react';
import { Building2, LogOut, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import type { Team } from '../../../types';
import type { WorkspaceMode } from '../../../infrastructure/repositories/workspacePreferenceRepository';
import { AmBrandLogo } from '../../../shared/ui/AmBrandLogo';
import { IconTacticalBoard } from '../../../shared/ui/SectionIcons';
import { VIEW_LABELS, type AppView } from '../domain/workspaceTypes';
import { TeamSwitcherDropdown } from './TeamSwitcherDropdown';

interface AppTopbarProps {
  workspaceMode: WorkspaceMode;
  canSwitchWorkspace: boolean;
  onSwitchWorkspace: (mode: WorkspaceMode) => void;
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  isSidebarCollapsed: boolean;
  onToggleSidebar: () => void;
  teams: Team[];
  activeTeam: Team | undefined;
  activeTeamId: string;
  teamCrestUrl?: string;
  onSelectTeam: (teamId: string) => void;
  clubName?: string | null;
  onLogout: () => void;
}

export const AppTopbar: React.FC<AppTopbarProps> = ({
  workspaceMode,
  canSwitchWorkspace,
  onSwitchWorkspace,
  activeView,
  onNavigate,
  isSidebarCollapsed,
  onToggleSidebar,
  teams,
  activeTeam,
  activeTeamId,
  teamCrestUrl,
  onSelectTeam,
  clubName,
  onLogout,
}) => {
  const defaultHomeView: AppView = workspaceMode === 'coordinator' ? 'coord-overview' : 'home';

  return (
    <header
      className="border-b border-slate-200 bg-white/95 backdrop-blur-sm z-30 shrink-0"
      style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
    >
      <div className="h-14 px-3 sm:px-4 flex items-center justify-between gap-2">
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        <button
          type="button"
          onClick={onToggleSidebar}
          className="hidden md:flex p-2 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 border border-transparent hover:border-slate-200 transition-colors items-center justify-center shrink-0 cursor-pointer"
          title={isSidebarCollapsed ? 'Expandir barra lateral' : 'Contraer barra lateral'}
          aria-label="Alternar barra lateral"
        >
          {isSidebarCollapsed ? <PanelLeftOpen className="w-4.5 h-4.5" /> : <PanelLeftClose className="w-4.5 h-4.5" />}
        </button>

        <button
          type="button"
          onClick={() => onNavigate(defaultHomeView)}
          className="flex items-center gap-2 min-w-0 text-left cursor-pointer"
          title={workspaceMode === 'coordinator' ? 'AM Manager · Coordinación' : 'AM Manager · Entrenador'}
        >
          <AmBrandLogo variant="light" size="sm" showText={false} />
          <div className="hidden sm:flex items-center gap-1.5 min-w-0">
            <span className="text-[13px] font-extrabold text-slate-900 tracking-tight truncate">
              AM Manager
            </span>
            <span className="text-[11px] font-medium text-slate-400 hidden lg:inline">
              · {workspaceMode === 'coordinator' ? 'Coordinación' : 'Entrenador'}
            </span>
          </div>
        </button>

        <span className="text-slate-300 text-sm font-light select-none">/</span>

        {workspaceMode === 'coach' ? (
          <TeamSwitcherDropdown
            teams={teams}
            activeTeam={activeTeam}
            activeTeamId={activeTeamId}
            teamCrestUrl={teamCrestUrl}
            onSelectTeam={onSelectTeam}
          />
        ) : (
          <div className="flex items-center gap-1.5 bg-emerald-50 border border-emerald-200 rounded-md px-2.5 h-8 min-w-0 max-w-[180px] sm:max-w-[240px]">
            <Building2 className="w-3.5 h-3.5 text-[#059669] shrink-0" />
            <span className="text-emerald-900 text-[12.5px] font-semibold truncate">
              {clubName || 'Dirección Deportiva'}
            </span>
          </div>
        )}

        <span className="hidden sm:inline text-slate-300 text-sm font-light select-none">/</span>
        <span className="hidden sm:inline text-[13px] font-semibold text-slate-700 truncate">
          {VIEW_LABELS[activeView]}
        </span>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {canSwitchWorkspace && (
          <div
            role="group"
            aria-label="Espacio de trabajo"
            className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 border border-slate-200"
          >
            <button
              type="button"
              onClick={() => onSwitchWorkspace('coach')}
              className={`h-7 px-2 sm:px-2.5 rounded-md text-[11.5px] font-semibold transition-colors cursor-pointer ${
                workspaceMode === 'coach'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Entrenador
            </button>
            <button
              type="button"
              onClick={() => onSwitchWorkspace('coordinator')}
              className={`h-7 px-2 sm:px-2.5 rounded-md text-[11.5px] font-semibold transition-colors cursor-pointer ${
                workspaceMode === 'coordinator'
                  ? 'bg-white text-[#059669] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Coordinación
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={() => onNavigate('tactics')}
          className="h-8 px-3 rounded-md bg-[#059669] hover:bg-[#047857] text-white text-[12px] font-semibold transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
        >
          <IconTacticalBoard className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Abrir Pizarra</span>
        </button>

        <button
          type="button"
          onClick={onLogout}
          title="Cerrar sesión"
          aria-label="Cerrar sesión"
          className="md:hidden h-8 w-8 rounded-md bg-white hover:bg-red-50 border border-slate-200 hover:border-red-200 text-slate-500 hover:text-red-600 flex items-center justify-center transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
        </button>
      </div>
      </div>
    </header>
  );
};
