import React from 'react';
import { BookOpen, ClipboardList, LayoutDashboard, Trophy, UserCog, Users } from 'lucide-react';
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

interface AppMobileNavProps {
  workspaceMode: WorkspaceMode;
  activeView: AppView;
  onNavigate: (view: AppView) => void;
}

type MobileNavItem = [AppView, string, React.FC<{ className?: string }>];

const COACH_MOBILE_ITEMS: MobileNavItem[] = [
  ['home', 'Inicio', IconDashboard],
  ['match', 'Partido', IconMatchDay],
  ['standings', 'Clasif.', Trophy],
  ['calendar', 'Agenda', IconPlanner],
  ['session-prep', 'Sesión', ClipboardList],
  ['roster', 'Plantilla', IconSquadJersey],
  ['tactics', 'Pizarra', IconTacticalBoard],
  ['rivals', 'Rivales', IconRivalsScouting],
  ['history', 'Historial', IconMatchHistory],
  ['stats', 'Stats', IconAnalytics],
  ['library', 'Biblioteca', IconExerciseLibrary],
  ['fines', 'Multas', IconWhistleCards],
  ['settings', 'Ajustes', IconSettingsSliders],
];

const COORDINATOR_MOBILE_ITEMS: MobileNavItem[] = [
  ['coord-overview', 'General', LayoutDashboard],
  ['coord-teams', 'Equipos', Users],
  ['coord-library', 'Biblioteca', BookOpen],
  ['tactics', 'Pizarra', IconTacticalBoard],
  ['coord-staff', 'Técnicos', UserCog],
  ['settings', 'Ajustes', IconSettingsSliders],
];

export const AppMobileNav: React.FC<AppMobileNavProps> = ({ workspaceMode, activeView, onNavigate }) => {
  const items = workspaceMode === 'coordinator' ? COORDINATOR_MOBILE_ITEMS : COACH_MOBILE_ITEMS;

  return (
    <nav
      className="md:hidden fixed bottom-0 w-full bg-white/95 backdrop-blur-sm border-t border-slate-200 z-50 flex items-center justify-start sm:justify-around overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] px-2 pt-1.5 gap-1"
      style={{ paddingBottom: 'max(0.375rem, env(safe-area-inset-bottom, 0px))' }}
    >
      {items.map(([view, label, IconComp]) => (
        <button
          key={view}
          type="button"
          onClick={() => onNavigate(view)}
          className={`px-2.5 py-1.5 min-w-[58px] shrink-0 rounded-md flex flex-col items-center gap-1 transition-colors ${
            activeView === view ? 'text-[#059669] bg-emerald-50 font-semibold' : 'text-slate-500'
          }`}
        >
          <IconComp className="w-4 h-4" />
          <span className="text-[10px] font-medium">{label}</span>
        </button>
      ))}
    </nav>
  );
};
