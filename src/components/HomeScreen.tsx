import { useState, useEffect } from 'react';
import { Plus } from 'lucide-react';
import { useSession, TrainingCategory } from '../context/SessionContext';
import { useTeam } from '../context/TeamContext';
import { MatchRecord } from '../types';
import { cacheService } from '../services/cacheService';
import { isActiveRoster, isCallable } from '../features/squad/domain/availability';
import { RfafStandingsWidget } from '../features/rfaf/components/RfafStandingsWidget';
import { RfafSyncModal } from '../features/rfaf/components/RfafSyncModal';
import { PwaInstallBanner } from '../features/pwa/components/PwaInstallBanner';
import { HomeKpiAndModules, type HomeNavTarget } from '../features/home/components/HomeKpiAndModules';
import { HomeMatchLogAndQuickLinks } from '../features/home/components/HomeMatchLogAndQuickLinks';
import { HomeNewSessionModal } from '../features/home/components/HomeNewSessionModal';

interface Props {
  onNavigate: (view: HomeNavTarget) => void;
}

export function HomeScreen({ onNavigate }: Props) {
  const { startMatchSession, startTrainingSession, savedExercises } = useSession();
  const { activeTeamId, activeTeam } = useTeam();
  const [showSessionModal, setShowSessionModal] = useState(false);
  const [rfafModal, setRfafModal] = useState<{ open: boolean; tab?: 'calendar' | 'standings' }>({ open: false });
  const [matchHistory, setMatchHistory] = useState<MatchRecord[]>(() =>
    activeTeamId ? cacheService.get<MatchRecord[]>(`matches_${activeTeamId}`, []) : []
  );

  useEffect(() => {
    if (activeTeamId) {
      import('../services/db').then(({ db }) => {
        db.getMatches(activeTeamId).then(matches => setMatchHistory(matches));
      });
    } else {
      setMatchHistory([]);
    }
  }, [activeTeamId]);

  const handleStartMatch = () => { startMatchSession(); setShowSessionModal(false); onNavigate('tactics'); };
  const handleStartTraining = (cat: TrainingCategory) => { startTrainingSession(cat); setShowSessionModal(false); onNavigate('tactics'); };

  const recentMatches = [...matchHistory].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 5);
  const totalRoster = activeTeam ? activeTeam.players.filter(isActiveRoster).length : 0;
  const availableCount = activeTeam ? activeTeam.players.filter(isCallable).length : 0;
  const injuredCount = activeTeam ? activeTeam.players.filter(p => isActiveRoster(p) && p.status === 'injured').length : 0;
  const suspendedCount = activeTeam ? activeTeam.players.filter(p => isActiveRoster(p) && p.isSuspended).length : 0;
  const unavailableCount = activeTeam ? activeTeam.players.filter(p => isActiveRoster(p) && p.status === 'unavailable' && !p.isSuspended).length : 0;

  return (
    <div className="max-w-6xl mx-auto w-full flex flex-col gap-6 pb-12">
      <PwaInstallBanner />

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              {activeTeam ? activeTeam.name : 'Espacio de Trabajo'}
            </h1>
            {activeTeam && (
              <span className="text-[11px] font-mono px-2 py-0.5 rounded border border-slate-200 bg-white text-slate-600">
                {activeTeam.modality}
              </span>
            )}
          </div>
          <p className="text-[13px] text-slate-500">
            Dirección técnica, planificación de sesiones y análisis competitivo en tiempo real.
          </p>
        </div>

        <button onClick={() => setShowSessionModal(true)} className="h-9 px-3.5 bg-[#059669] hover:bg-[#047857] text-white font-semibold text-[12px] rounded-md transition-colors flex items-center gap-1.5 cursor-pointer self-start md:self-auto">
          <Plus className="w-3.5 h-3.5" />
          <span>Nueva Sesión</span>
        </button>
      </div>

      <RfafStandingsWidget onOpenSyncModal={tab => setRfafModal({ open: true, tab })} onViewFullStandings={() => onNavigate('standings')} />

      <HomeKpiAndModules
        totalRoster={totalRoster} availableCount={availableCount} injuredCount={injuredCount}
        suspendedCount={suspendedCount} unavailableCount={unavailableCount}
        savedExercisesCount={savedExercises.length} onNavigate={onNavigate}
      />

      <HomeMatchLogAndQuickLinks recentMatches={recentMatches} activeTeamName={activeTeam?.name} onNavigate={onNavigate} />

      <RfafSyncModal isOpen={rfafModal.open} onClose={() => setRfafModal({ open: false })} initialTab={rfafModal.tab || 'calendar'} />
      <HomeNewSessionModal isOpen={showSessionModal} onClose={() => setShowSessionModal(false)} onStartMatch={handleStartMatch} onStartTraining={handleStartTraining} />
    </div>
  );
}
