import React from 'react';
import { BookOpen, Building2, ClipboardList, LayoutDashboard, LogOut, Trophy, UserCog, Users } from 'lucide-react';
import type { WorkspaceMode } from '../../../infrastructure/repositories/workspacePreferenceRepository';
import type { AppView } from '../domain/workspaceTypes';
import {
  IconAnalytics,
  IconDashboard,
  IconExerciseLibrary,
  IconMatchDay,
  IconMatchHistory,
  IconPlanner,
  IconRivalsScouting,
  IconSettingsSliders,
  IconSquadJersey,
  IconTacticalBoard,
  IconWhistleCards,
} from '../../../shared/ui/SectionIcons';

interface AppSidebarProps {
  workspaceMode: WorkspaceMode;
  clubName?: string | null;
  activeView: AppView;
  isCollapsed: boolean;
  onNavigate: (view: AppView) => void;
  onLogout: () => void;
}

export const AppSidebar: React.FC<AppSidebarProps> = ({
  workspaceMode,
  clubName,
  activeView,
  isCollapsed,
  onNavigate,
  onLogout,
}) => {
  const navItem = (view: AppView, label: string, IconComp: React.FC<{ className?: string }>) => {
    const isActive = activeView === view;
    return (
      <button
        key={view}
        type="button"
        onClick={() => onNavigate(view)}
        title={isCollapsed ? label : undefined}
        className={`w-full h-8 rounded-md flex items-center transition-colors text-[13px] cursor-pointer ${
          isCollapsed ? 'justify-center px-0' : 'px-2.5 gap-2.5'
        } ${
          isActive
            ? 'bg-emerald-50 text-emerald-800 font-semibold border border-emerald-200'
            : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-transparent'
        }`}
      >
        <IconComp className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#059669]' : 'text-slate-400'}`} />
        {!isCollapsed && <span className="truncate">{label}</span>}
      </button>
    );
  };

  return (
    <aside
      className={`hidden md:flex flex-col bg-white border-r border-slate-200 shrink-0 z-20 h-full transition-all duration-150 ${
        isCollapsed ? 'w-[64px]' : 'w-[228px]'
      }`}
    >
      {workspaceMode === 'coordinator' && !isCollapsed && (
        <div className="px-3.5 py-3 border-b border-slate-200 bg-slate-50/70">
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[#059669]">
            <Building2 className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">AM Manager · Coordinación</span>
          </div>
          <div className="text-[12.5px] font-bold text-slate-900 truncate mt-0.5">
            {clubName || 'Dirección Deportiva'}
          </div>
        </div>
      )}

      <nav className="flex-1 overflow-y-auto custom-scrollbar px-2.5 py-4 space-y-5">
        {workspaceMode === 'coordinator' ? (
          <div className="space-y-1">
            {!isCollapsed && (
              <div className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Dirección Deportiva
              </div>
            )}
            {navItem('coord-overview', 'Panel General', LayoutDashboard)}
            {navItem('coord-teams', 'Equipos del Club', Users)}
            {navItem('coord-library', 'Biblioteca del Club', BookOpen)}
            {navItem('tactics', 'Pizarra Táctica', IconTacticalBoard)}
            {navItem('coord-staff', 'Cuerpo Técnico', UserCog)}
          </div>
        ) : (
          <>
            <div className="space-y-1">
              {!isCollapsed && (
                <div className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Espacio de Trabajo
                </div>
              )}
              {navItem('home', 'Resumen', IconDashboard)}
              {navItem('calendar', 'Planificador', IconPlanner)}
              {navItem('session-prep', 'Preparación de Sesiones', ClipboardList)}
            </div>

            <div className="space-y-1">
              {!isCollapsed && (
                <div className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Dirección de Equipo
                </div>
              )}
              {navItem('roster', 'Plantilla', IconSquadJersey)}
              {navItem('stats', 'Rendimiento', IconAnalytics)}
              {navItem('fines', 'Régimen Interno', IconWhistleCards)}
            </div>

            <div className="space-y-1">
              {!isCollapsed && (
                <div className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Táctica y Competición
                </div>
              )}
              {navItem('match', 'Día de Partido', IconMatchDay)}
              {navItem('standings', 'Clasificación', Trophy)}
              {navItem('tactics', 'Pizarra Táctica', IconTacticalBoard)}
              {navItem('library', 'Biblioteca', IconExerciseLibrary)}
              {navItem('history', 'Historial', IconMatchHistory)}
              {navItem('rivals', 'Rivales & Scouting', IconRivalsScouting)}
            </div>
          </>
        )}
      </nav>

      <div className="p-2.5 border-t border-slate-200 shrink-0 space-y-1">
        {navItem('settings', 'Configuración', IconSettingsSliders)}
        <button
          type="button"
          onClick={onLogout}
          title={isCollapsed ? 'Cerrar Sesión' : undefined}
          className={`w-full h-8 rounded-md flex items-center transition-colors text-[13px] text-slate-600 hover:text-red-600 hover:bg-red-50 border border-transparent cursor-pointer ${
            isCollapsed ? 'justify-center px-0' : 'px-2.5 gap-2.5'
          }`}
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {!isCollapsed && <span className="truncate">Cerrar Sesión</span>}
        </button>
      </div>
    </aside>
  );
};
