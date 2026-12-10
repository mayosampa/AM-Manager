import React, { Suspense } from 'react';
import { ArrowUpRight, ClipboardEdit, Loader2, Lock, ShieldCheck, Zap } from 'lucide-react';
import { db, matchSessionKey } from '../services/db';
import { sanitizePlayerList } from '../features/match/domain/matchSanitizer';
import { useMatchDashboardController } from '../features/match/hooks/useMatchDashboardController';
import { MatchActiveSessionPrompt } from '../features/match/components/MatchActiveSessionPrompt';
import { MatchUpcomingHubCard } from '../features/match/components/MatchUpcomingHubCard';
import { RivalScoutingModal } from '../features/rivals/components/RivalScoutingModal';
import { RfafStandingsWidget } from '../features/rfaf/components/RfafStandingsWidget';
import { RfafSyncModal } from '../features/rfaf/components/RfafSyncModal';

const LiveMatch = React.lazy(() => import('./LiveMatch').then(m => ({ default: m.LiveMatch })));
const ManualMatchEntry = React.lazy(() => import('./ManualMatchEntry').then(m => ({ default: m.ManualMatchEntry })));
const PreMatch = React.lazy(() => import('./PreMatch').then(m => ({ default: m.PreMatch })));

interface MatchDashboardProps {
  onNavigate?: (view: any) => void;
}

export function MatchDashboard({ onNavigate }: MatchDashboardProps) {
  const ctrl = useMatchDashboardController();

  if (ctrl.hasActiveSession && ctrl.phase === 'hub') {
    return (
      <MatchActiveSessionPrompt
        onResume={() => { ctrl.setHasActiveSession(false); ctrl.setPhase('live'); }}
        onDiscard={() => {
          if (window.confirm('¿Seguro que deseas descartar este partido? Los datos no guardados se perderán.')) {
            db.deleteAppState(matchSessionKey(ctrl.activeTeam?.id));
            ctrl.setHasActiveSession(false);
          }
        }}
      />
    );
  }

  if (ctrl.phase === 'live') {
    return (
      <Suspense fallback={<div className="flex-1 flex items-center justify-center p-12"><Loader2 className="w-6 h-6 animate-spin text-[#059669]" /></div>}>
        <LiveMatch
          squad={ctrl.safeLiveSquad}
          bench={[]}
          onNavigate={onNavigate || (() => {})}
          onCancel={() => ctrl.setPhase('hub')}
          scheduledMatch={!ctrl.isAdHoc && ctrl.upcomingMatch ? ctrl.safeActiveMatch : null}
        />
      </Suspense>
    );
  }

  if (ctrl.phase === 'manual') {
    return (
      <Suspense fallback={<div className="flex-1 flex items-center justify-center p-12"><Loader2 className="w-6 h-6 animate-spin text-[#059669]" /></div>}>
        <ManualMatchEntry
          activeTeam={ctrl.activeTeam}
          upcomingMatch={!ctrl.isAdHoc ? ctrl.upcomingMatch : null}
          onComplete={() => { ctrl.setSelectedMatchKey(null); ctrl.setPhase('hub'); }}
          onCancel={() => ctrl.setPhase('hub')}
        />
      </Suspense>
    );
  }

  if (ctrl.phase === 'callup') {
    return (
      <Suspense fallback={<div className="flex-1 flex items-center justify-center p-12"><Loader2 className="w-6 h-6 animate-spin text-[#059669]" /></div>}>
        <PreMatch
          key={ctrl.isAdHoc ? 'adhoc' : ctrl.safeActiveMatch.planKey || ctrl.safeActiveMatch.date || 'scheduled'}
          basePlayers={ctrl.basePlayers}
          upcomingMatch={ctrl.safeActiveMatch}
          isAdHoc={ctrl.isAdHoc}
          onCancel={() => ctrl.setPhase('hub')}
          onStartLive={selectedSquad => {
            const clean = sanitizePlayerList(selectedSquad, ctrl.roster);
            ctrl.setSquad(clean.length > 0 ? clean : ctrl.basePlayers);
            ctrl.setPhase('live');
          }}
          onSaveCallUp={ctrl.saveCallUp}
        />
      </Suspense>
    );
  }

  return (
    <div className="flex flex-col gap-6 max-w-4xl mx-auto w-full pb-20">
      <div className="pb-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-bold text-slate-900 tracking-tight mb-1">Día de Partido</h1>
          <p className="text-slate-600 text-[13px]">Preparación de convocatoria, análisis del rival, cronómetro en directo y registro de actas.</p>
        </div>
        {(ctrl.teamSettings?.rfafLink || ctrl.suspendedPlayers.length > 0) && (
          <button
            type="button"
            onClick={() => ctrl.openCallUpPhase(!ctrl.upcomingMatch)}
            className="px-3.5 py-2 rounded-lg bg-emerald-50 hover:bg-emerald-100/70 border border-emerald-200 text-left flex items-center gap-2.5 transition-colors cursor-pointer shrink-0"
          >
            <ShieldCheck className="w-4 h-4 text-[#059669] shrink-0" />
            <div className="text-[11px]">
              <div className="font-bold text-slate-900">
                Control de Sanciones {ctrl.teamSettings?.rfafLink?.clubRfaf ? `· ${ctrl.teamSettings.rfafLink.clubRfaf}` : ''}
              </div>
              <div className="text-slate-600 text-[11px]">
                {ctrl.suspendedPlayers.length > 0 ? (
                  <span className="text-rose-600 font-semibold font-mono tabular-nums">
                    <Lock className="w-2.5 h-2.5 inline mr-0.5" />{ctrl.suspendedPlayers.length} sancionado(s) bloqueado(s)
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
        upcomingRivalName={ctrl.upcomingRivalName}
        onOpenSyncModal={tab => ctrl.setRfafModal({ open: true, tab })}
        onViewFullStandings={() => onNavigate?.('standings')}
      />

      <MatchUpcomingHubCard
        upcomingMatch={ctrl.upcomingMatch}
        allUnplayed={ctrl.allUnplayed}
        pastUnplayed={ctrl.pastUnplayed}
        futureUnplayed={ctrl.futureUnplayed}
        upcomingH2H={ctrl.upcomingH2H}
        officialSanctionsUrl={ctrl.officialSanctionsUrl}
        onSelectMatchKey={ctrl.setSelectedMatchKey}
        onOpenCallUp={() => ctrl.openCallUpPhase(!ctrl.upcomingMatch)}
        onOpenManual={() => { ctrl.setIsAdHoc(false); ctrl.setPhase('manual'); }}
        onOpenScouting={rivalName => ctrl.setScoutingModal({ open: true, rivalName })}
        onStartLive={() => ctrl.startLiveMatch(!ctrl.upcomingMatch)}
      />

      <div>
        <h3 className="text-slate-500 font-bold uppercase tracking-wider text-[11px] mb-3">Operaciones Manuales y Amistosos</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button type="button" onClick={() => ctrl.openCallUpPhase(true)} className="flex items-start justify-between bg-white border border-slate-200 p-4 rounded-xl hover:border-emerald-300 transition-colors group text-left cursor-pointer shadow-xs">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-md bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0 mt-0.5"><Zap className="w-4 h-4 text-[#059669]" /></div>
              <div>
                <h4 className="text-slate-900 font-bold text-[14px]">Partido Rápido / Amistoso</h4>
                <p className="text-slate-600 text-[12px] mt-0.5 leading-relaxed">Configura convocatoria y lanza el cronómetro en vivo sin cita previa en calendario.</p>
              </div>
            </div>
            <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-[#059669] shrink-0 transition-colors" />
          </button>

          <button type="button" onClick={() => { ctrl.setIsAdHoc(true); ctrl.setPhase('manual'); }} className="flex items-start justify-between bg-white border border-slate-200 p-4 rounded-xl hover:border-emerald-300 transition-colors group text-left cursor-pointer shadow-xs">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-md bg-slate-50 border border-slate-200 flex items-center justify-center shrink-0 mt-0.5"><ClipboardEdit className="w-4 h-4 text-slate-600" /></div>
              <div>
                <h4 className="text-slate-900 font-bold text-[14px]">Registrar Acta Finalizada</h4>
                <p className="text-slate-600 text-[12px] mt-0.5 leading-relaxed">Introduce marcador, minutos, eventos y estadísticas de un partido ya disputado.</p>
              </div>
            </div>
            <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-[#059669] shrink-0 transition-colors" />
          </button>
        </div>
      </div>

      <RivalScoutingModal isOpen={ctrl.scoutingModal.open} onClose={() => ctrl.setScoutingModal({ open: false })} teamId={ctrl.activeTeam?.id} teamName={ctrl.activeTeam?.name} initialRivalName={ctrl.scoutingModal.rivalName} matches={ctrl.savedMatchesList} />
      <RfafSyncModal isOpen={ctrl.rfafModal.open} onClose={() => ctrl.setRfafModal({ open: false })} initialTab={ctrl.rfafModal.tab || 'calendar'} onCalendarUpdated={ctrl.refreshPlan} />
    </div>
  );
}
