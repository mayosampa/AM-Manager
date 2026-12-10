import React, { useState, useEffect, Suspense } from 'react';
import { Loader2, X, AlertTriangle } from 'lucide-react';
import { useSession } from './context/SessionContext';
import { supabase } from './services/supabase';
import { performCleanLogout } from './services/authSession';
import { getLocalTodayDateString } from './services/matchSync';
import { LandingPage } from './components/LandingPage';
import { Login } from './components/Login';
import { RegisterPage } from './components/RegisterPage';
import { AmBrandLogo } from './shared/ui/AmBrandLogo';
import { AmWatermark } from './shared/ui/AmWatermark';
import { PasswordRecoveryModal } from './features/auth/components/PasswordRecoveryModal';
import { CookieConsentBanner } from './features/legal/components/CookieConsentBanner';
import { useTeam } from './context/TeamContext';
import { useClubMembership } from './features/club/hooks/useClubMembership';
import { useWorkspaceController } from './features/workspace/hooks/useWorkspaceController';
import { AppTopbar } from './features/workspace/components/AppTopbar';
import { AppSidebar } from './features/workspace/components/AppSidebar';
import { AppMobileNav } from './features/workspace/components/AppMobileNav';
import type { AppView } from './features/workspace/domain/workspaceTypes';

export type { AppView };

const TacticalBoard = React.lazy(() => import('./features/tactical-board/components/TacticalBoard').then(m => ({ default: m.TacticalBoard })));
const HomeScreen = React.lazy(() => import('./components/HomeScreen').then(m => ({ default: m.HomeScreen })));
const TeamManagement = React.lazy(() => import('./components/TeamManagement').then(m => ({ default: m.TeamManagement })));
const LibraryScreen = React.lazy(() => import('./components/LibraryScreen').then(m => ({ default: m.LibraryScreen })));
const SettingsScreen = React.lazy(() => import('./components/SettingsScreen').then(m => ({ default: m.SettingsScreen })));
const MatchDashboard = React.lazy(() => import('./components/MatchDashboard').then(m => ({ default: m.MatchDashboard })));
const MatchHistory = React.lazy(() => import('./components/MatchHistory').then(m => ({ default: m.MatchHistory })));
const PlayerStatistics = React.lazy(() => import('./components/PlayerStatistics').then(m => ({ default: m.PlayerStatistics })));
const TrainingPlanner = React.lazy(() => import('./components/TrainingPlanner').then(m => ({ default: m.TrainingPlanner })));
const SessionPreparationScreen = React.lazy(() => import('./components/planner/SessionPreparationScreen').then(m => ({ default: m.SessionPreparationScreen })));
const FinesManagement = React.lazy(() => import('./components/FinesManagement').then(m => ({ default: m.FinesManagement })));
const RivalsScreen = React.lazy(() => import('./features/rivals/components/RivalsScreen').then(m => ({ default: m.RivalsScreen })));
const StandingsScreen = React.lazy(() => import('./features/rfaf/components/StandingsScreen').then(m => ({ default: m.StandingsScreen })));
const ClubDashboardScreen = React.lazy(() => import('./features/club/components/ClubDashboardScreen').then(m => ({ default: m.ClubDashboardScreen })));

type UnauthView = 'landing' | 'login' | 'register';

function resolveInitialUnauthView(): UnauthView {
  try {
    const cleanPath = (window.location.pathname || '/').replace(/\/+$/, '').toLowerCase() || '/';
    if (cleanPath === '/registro' || cleanPath === '/register') return 'register';
    if (cleanPath === '/login') return 'login';
  } catch { /* ignore */ }
  return 'landing';
}

export default function App() {
  const [libraryInitialTab, setLibraryInitialTab] = useState<'private' | 'club' | 'community' | undefined>(undefined);
  const [selectedSessionDateKey, setSelectedSessionDateKey] = useState<string>(() => getLocalTodayDateString());
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [unauthView, setUnauthView] = useState<UnauthView>(() => resolveInitialUnauthView());
  const [showPasswordRecovery, setShowPasswordRecovery] = useState(false);

  const { sessionId } = useSession();
  const { teamSettings, teams, teamsLoaded, activeTeam, activeTeamId, selectTeam, syncError, clearSyncError } = useTeam();
  const { membership, loading: membershipLoading, isCoordinator } = useClubMembership();
  const { workspaceMode, canSwitchWorkspace, activeView, setActiveView, switchWorkspaceMode } = useWorkspaceController({
    isCoordinator, membershipLoading, ownTeamsCount: teams.length, teamsLoaded,
  });

  const navigateUnauthView = (next: UnauthView) => {
    setUnauthView(next);
    try {
      if (!window.location.search && !window.location.hash) {
        const nextPath = next === 'register' ? '/registro' : next === 'login' ? '/login' : '/';
        if (window.location.pathname !== nextPath) window.history.replaceState({}, document.title, nextPath);
      }
    } catch { /* ignore */ }
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => setIsAuthenticated(!!session));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setIsAuthenticated(!!session);
      if (session) {
        try {
          const cleanPath = (window.location.pathname || '/').replace(/\/+$/, '').toLowerCase();
          if ((cleanPath === '/registro' || cleanPath === '/register' || cleanPath === '/login') && !window.location.search && !window.location.hash) {
            window.history.replaceState({}, document.title, '/');
          }
        } catch { /* ignore */ }
      }
      if (event === 'SIGNED_OUT') setUnauthView('landing');
      if (event === 'PASSWORD_RECOVERY') setShowPasswordRecovery(true);
    });
    return () => subscription.unsubscribe();
  }, []);

  if (isAuthenticated === null) {
    return (
      <div className="h-screen bg-[#F8FAFC] flex flex-col items-center justify-center gap-6 p-6">
        <AmBrandLogo variant="light" size="xl" showText={true} subtitle="Software Profesional de Gestión Táctica y Deportiva" />
        <div className="flex items-center gap-2 text-emerald-700 text-[12px] font-mono">
          <Loader2 className="w-4 h-4 animate-spin text-[#059669]" />
          <span>Iniciando entorno táctico...</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    if (unauthView === 'register') return <RegisterPage onBackToLanding={() => navigateUnauthView('landing')} onGoToLogin={() => navigateUnauthView('login')} />;
    if (unauthView === 'login') return <Login onBackToLanding={() => navigateUnauthView('landing')} onGoToRegister={() => navigateUnauthView('register')} />;
    return <LandingPage onLogin={() => navigateUnauthView('login')} onRegister={() => navigateUnauthView('register')} />;
  }

  const exitBoardView = workspaceMode === 'coordinator' ? 'coord-overview' : 'home';

  return (
    <div className="h-screen bg-[#F8FAFC] text-slate-900 font-sans flex flex-col overflow-hidden">
      {syncError && (
        <div role="alert" className="fixed top-16 right-4 z-[200] max-w-md bg-red-50 border border-red-200 text-red-900 px-4 py-3 rounded-lg shadow-md flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0 text-[12px]"><div className="font-semibold text-red-800">Error de sincronización</div><div className="text-red-700 mt-0.5">{syncError}</div></div>
          <button type="button" onClick={clearSyncError} className="text-red-400 hover:text-red-700 p-1 rounded cursor-pointer" aria-label="Cerrar error de sincronización"><X className="w-3.5 h-3.5" /></button>
        </div>
      )}

      {activeView === 'tactics' ? (
        <div className="fixed inset-0 z-40 w-screen h-[100dvh] flex flex-col bg-[#F8FAFC] text-slate-900 overflow-hidden">
          <Suspense fallback={<div className="flex-1 flex items-center justify-center bg-[#F8FAFC]"><Loader2 className="w-5 h-5 animate-spin text-[#059669]" /></div>}>
            <TacticalBoard key={sessionId} defaultVisibility={workspaceMode === 'coordinator' ? 'club' : 'private'} onExit={() => setActiveView(exitBoardView)} />
          </Suspense>
        </div>
      ) : (
        <>
          <AppTopbar
            workspaceMode={workspaceMode} canSwitchWorkspace={canSwitchWorkspace} onSwitchWorkspace={switchWorkspaceMode}
            activeView={activeView} onNavigate={setActiveView} isSidebarCollapsed={isSidebarCollapsed} onToggleSidebar={() => setIsSidebarCollapsed(p => !p)}
            teams={teams} activeTeam={activeTeam} activeTeamId={activeTeamId} teamCrestUrl={teamSettings?.crestUrl} onSelectTeam={selectTeam}
            clubName={membership.club?.name} onLogout={() => void performCleanLogout()}
          />
          <div className="flex flex-1 min-h-0 overflow-hidden">
            <AppSidebar
              workspaceMode={workspaceMode} clubName={membership.club?.name} activeView={activeView}
              isCollapsed={isSidebarCollapsed} onNavigate={setActiveView} onLogout={() => void performCleanLogout()}
            />
            <main className="flex-1 flex flex-col min-w-0 overflow-hidden relative pb-14 md:pb-0 bg-[#F8FAFC]">
              <div className="pointer-events-none select-none absolute -right-12 bottom-4 z-0 overflow-hidden"><AmWatermark className="w-[420px] h-[420px] opacity-[0.035] text-slate-900" /></div>
              <div className="relative z-10 flex-1 overflow-y-auto overflow-x-hidden flex flex-col custom-scrollbar am-editorial-light p-4 sm:p-6 lg:p-8">
                <Suspense fallback={<div className="flex-1 flex items-center justify-center"><Loader2 className="w-5 h-5 animate-spin text-[#059669]" /></div>}>
                  {workspaceMode === 'coordinator' ? (
                    <>
                      {activeView === 'coord-overview' && <ClubDashboardScreen section="overview" onOpenClubLibrary={() => setActiveView('coord-library')} onOpenTeamsSection={() => setActiveView('coord-teams')} />}
                      {activeView === 'coord-teams' && <ClubDashboardScreen section="teams" />}
                      {activeView === 'coord-library' && <LibraryScreen coordinatorMode initialTab="club" onNavigate={v => setActiveView(v)} />}
                      {activeView === 'coord-staff' && <ClubDashboardScreen section="staff" />}
                      {activeView === 'settings' && <SettingsScreen workspaceMode="coordinator" onTeamCreatedSwitchToCoach={() => switchWorkspaceMode('coach')} />}
                    </>
                  ) : (
                    <>
                      {activeView === 'home' && <HomeScreen onNavigate={setActiveView} />}
                      {activeView === 'roster' && <TeamManagement />}
                      {activeView === 'fines' && <FinesManagement />}
                      {activeView === 'settings' && <SettingsScreen workspaceMode="coach" />}
                      {activeView === 'match' && <MatchDashboard onNavigate={setActiveView} />}
                      {activeView === 'standings' && <StandingsScreen />}
                      {activeView === 'history' && <MatchHistory onNavigate={setActiveView} />}
                      {activeView === 'rivals' && <RivalsScreen />}
                      {activeView === 'stats' && <PlayerStatistics />}
                      {activeView === 'library' && <LibraryScreen onNavigate={setActiveView} initialTab={libraryInitialTab} onConsumeInitialTab={() => setLibraryInitialTab(undefined)} onOpenSessionPrep={k => { setSelectedSessionDateKey(k); setActiveView('session-prep'); }} />}
                      {activeView === 'calendar' && <TrainingPlanner onOpenSessionPrep={k => { setSelectedSessionDateKey(k); setActiveView('session-prep'); }} onOpenMatchHub={k => { try { sessionStorage.setItem('am_selected_match_date', k); } catch { /* ignore */ } setActiveView('match'); }} />}
                      {activeView === 'session-prep' && <SessionPreparationScreen selectedDateKey={selectedSessionDateKey} onChangeDateKey={setSelectedSessionDateKey} onBackToCalendar={() => setActiveView('calendar')} />}
                    </>
                  )}
                </Suspense>
              </div>
            </main>
          </div>
          <AppMobileNav workspaceMode={workspaceMode} activeView={activeView} onNavigate={setActiveView} />
        </>
      )}
      <PasswordRecoveryModal isOpen={showPasswordRecovery} onComplete={() => setShowPasswordRecovery(false)} />
      <CookieConsentBanner />
    </div>
  );
}
