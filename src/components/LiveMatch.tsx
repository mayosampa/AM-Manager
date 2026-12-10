import { useEffect, useState } from 'react';
import type { Player } from '../types';
import { useTeam } from '../context/TeamContext';
import { db, matchSessionKey } from '../services/db';
import { getLocalTodayDateString } from '../services/matchSync';
import { MetricsConfigModal } from '../shared/ui/MetricsConfigModal';
import { QuickMatchBoardModal } from '../features/tactical-board/components/QuickMatchBoardModal';
import { sanitizeLiveMatchSession, sanitizePlayerList, type SanitizedLiveMatchSession } from '../features/match/domain/matchSanitizer';
import { useLiveMatchController } from '../features/match/hooks/useLiveMatchController';
import { LiveMatchSetupCard } from '../features/match/components/LiveMatchSetupCard';
import { LiveMatchScoreboardHeader } from '../features/match/components/LiveMatchScoreboardHeader';
import { LiveMatchActionPad } from '../features/match/components/LiveMatchActionPad';
import { LiveMatchSquadAndStatsCol } from '../features/match/components/LiveMatchSquadAndStatsCol';
import { LiveMatchTimelineCol } from '../features/match/components/LiveMatchTimelineCol';
import { LiveMatchGoalAndOwnGoalModals } from '../features/match/components/LiveMatchGoalAndOwnGoalModals';
import { LiveMatchEventModals } from '../features/match/components/LiveMatchEventModals';

interface LiveMatchProps {
  squad: Player[];
  bench: Player[];
  onNavigate: (view: any) => void;
  scheduledMatch?: any;
  onCancel?: () => void;
}

function LiveMatchInner(props: LiveMatchProps & { initialSession: SanitizedLiveMatchSession | null }) {
  const ctrl = useLiveMatchController(props);

  if (!ctrl.matchConfig) {
    return (
      <LiveMatchSetupCard
        teamId={ctrl.activeTeam?.id}
        modality={ctrl.activeTeam?.modality}
        scheduledMatch={props.scheduledMatch}
        setupForm={ctrl.setupForm}
        allAvailable={ctrl.allAvailable}
        selectedStartersIds={ctrl.selectedStartersIds}
        captainId={ctrl.captainId}
        onChangeForm={ctrl.setSetupForm}
        onToggleStarter={id => {
          const limit = ctrl.activeTeam?.modality === 'F7' ? 7 : 11;
          if (ctrl.selectedStartersIds.includes(id)) {
            ctrl.setSelectedStartersIds(prev => prev.filter(x => x !== id));
            if (ctrl.captainId === id) ctrl.setCaptainId(null);
          } else if (ctrl.selectedStartersIds.length < limit) {
            ctrl.setSelectedStartersIds(prev => [...prev, id]);
          }
        }}
        onToggleCaptain={id => ctrl.setCaptainId(prev => (prev === id ? null : id))}
        onStart={ctrl.startMatch}
        onExit={ctrl.handleExitSetup}
      />
    );
  }

  return (
    <div className="flex flex-col h-full bg-[#F8FAFC] w-full relative">
      <LiveMatchScoreboardHeader
        matchConfig={ctrl.matchConfig}
        score={ctrl.score}
        period={ctrl.period}
        displayTime={ctrl.displayTime}
        isRunning={ctrl.isRunning}
        onToggleTimer={ctrl.toggleTimer}
        onPeriodTransition={ctrl.handlePeriodTransition}
        onOpenBoard={() => ctrl.setShowTacticalBoardModal(true)}
      />

      <div className="flex-1 overflow-y-auto w-full p-2.5 sm:p-4 lg:p-5 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 lg:gap-4.5 items-start">
          <LiveMatchActionPad
            condition={ctrl.matchConfig.condition}
            score={ctrl.score}
            events={ctrl.events}
            teamStats={ctrl.teamStats}
            statMetrics={ctrl.statMetrics}
            pendingEvent={ctrl.pendingEvent}
            teamSelectEvent={ctrl.teamSelectEvent}
            subStep={ctrl.subStep}
            goalFlow={ctrl.goalFlow}
            onSelectEvent={ctrl.handleEventSelect}
            onRivalGoal={ctrl.handleRivalGoal}
            onOpenOwnGoal={() => ctrl.setOwnGoalModal('choose')}
            onAddNote={ctrl.handleAddNote}
            onCancelEvent={ctrl.cancelEvent}
            onGoalQuestion={ctrl.handleGoalQuestion}
            onOpenMetricsModal={() => ctrl.setIsMetricsModalOpen(true)}
          />

          <LiveMatchSquadAndStatsCol
            onField={ctrl.onField}
            availableBench={ctrl.availableBench}
            events={ctrl.events}
            teamStats={ctrl.teamStats}
            statMetrics={ctrl.statMetrics}
            matchConfig={ctrl.matchConfig}
            pendingEvent={ctrl.pendingEvent}
            subStep={ctrl.subStep}
            goalFlow={ctrl.goalFlow}
            onAssignPlayer={ctrl.assignEventToPlayer}
            onAdjustStat={ctrl.adjustTeamStat}
            onUpdatePossession={ctrl.updatePossession}
          />

          <LiveMatchTimelineCol
            events={ctrl.events}
            allPlayers={ctrl.allPlayers}
            matchConfig={ctrl.matchConfig}
            onDeleteEvent={ctrl.handleDeleteEvent}
          />
        </div>
      </div>

      <LiveMatchGoalAndOwnGoalModals
        onField={ctrl.onField}
        goalFlow={ctrl.goalFlow}
        ownGoalModal={ctrl.ownGoalModal}
        onCancel={ctrl.cancelEvent}
        onAssignScorer={ctrl.assignGoalScorer}
        onAssignAssister={ctrl.assignGoalAssister}
        onGoalQuestion={ctrl.handleGoalQuestion}
        onOwnGoalFavor={ctrl.handleOwnGoalFavor}
        onSelectOwnGoalContra={() => ctrl.setOwnGoalModal('contra_player')}
        onOwnGoalContra={ctrl.handleOwnGoalContra}
      />

      <LiveMatchEventModals
        onField={ctrl.onField}
        availableBench={ctrl.availableBench}
        matchConfig={ctrl.matchConfig}
        score={ctrl.score}
        pendingEvent={ctrl.pendingEvent}
        teamSelectEvent={ctrl.teamSelectEvent}
        subStep={ctrl.subStep}
        isEndMatchModalOpen={ctrl.isEndMatchModalOpen}
        isSaving={ctrl.isSaving}
        saveToast={ctrl.saveToast}
        onCancel={ctrl.cancelEvent}
        onAssignPlayer={ctrl.assignEventToPlayer}
        onSelectTeam={ctrl.handleSelectTeamForAction}
        onCloseEndModal={() => ctrl.setIsEndMatchModalOpen(false)}
        onConfirmEndMatch={() => void ctrl.confirmEndMatch()}
      />

      <MetricsConfigModal isOpen={ctrl.isMetricsModalOpen} onClose={() => ctrl.setIsMetricsModalOpen(false)} />
      <QuickMatchBoardModal
        isOpen={ctrl.showTacticalBoardModal}
        onClose={() => ctrl.setShowTacticalBoardModal(false)}
        matchTitle={`${ctrl.matchConfig.myTeamName} vs ${ctrl.matchConfig.opponent}`}
      />
    </div>
  );
}

export function LiveMatch(props: LiveMatchProps) {
  const { activeTeam } = useTeam();
  const [session, setSession] = useState<SanitizedLiveMatchSession | null | undefined>(undefined);

  useEffect(() => {
    let active = true;
    const key = matchSessionKey(activeTeam?.id);
    const roster = Array.isArray(activeTeam?.players) ? activeTeam.players.filter((p): p is Player => Boolean(p && p.id)) : [];
    const safeSquad = sanitizePlayerList(props.squad, roster);
    const safeBench = sanitizePlayerList(props.bench, roster);

    (async () => {
      try {
        const data = await db.getAppState(key);
        if (!active) return;
        const sanitized = sanitizeLiveMatchSession(data, roster, safeSquad, safeBench, getLocalTodayDateString());
        if (data && !sanitized) {
          db.deleteAppState(key).catch(() => {});
        }
        setSession(sanitized);
      } catch {
        if (active) setSession(null);
      }
    })();

    return () => { active = false; };
  }, [activeTeam?.id]);

  if (session === undefined) {
    return <div className="p-10 text-center text-slate-600 font-medium">Cargando sesión de partido...</div>;
  }
  return <LiveMatchInner {...props} initialSession={session} />;
}
