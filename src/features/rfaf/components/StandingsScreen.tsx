import React, { useState } from 'react';
import { Compass, Swords, TrendingUp, Trophy } from 'lucide-react';
import { RivalScoutingModal } from '../../rivals/components/RivalScoutingModal';
import { useStandingsHub } from '../hooks/useStandingsHub';
import { DirectRivalsRunInPanel } from './DirectRivalsRunInPanel';
import { GroupMatchdayPanel } from './GroupMatchdayPanel';
import { LeagueCalendarPanel } from './LeagueCalendarPanel';
import { LeagueProjectionPanel } from './LeagueProjectionPanel';
import { RfafSyncModal } from './RfafSyncModal';
import { StandingsHeroHeader } from './StandingsHeroHeader';
import { StandingsTableCard } from './StandingsTableCard';
import { StandingsZoneConfigPopover } from './StandingsZoneConfigPopover';

type StandingsSubView = 'split' | 'matchday' | 'projection' | 'runin';

const SUB_TABS = [
  { id: 'split', label: 'Tabla y Filtros', icon: Trophy },
  { id: 'matchday', label: 'La Jornada', icon: Swords },
  { id: 'projection', label: 'Proyección IA', icon: TrendingUp },
  { id: 'runin', label: 'Run-In & Calendario', icon: Compass },
] as const;

export const StandingsScreen: React.FC = () => {
  const hub = useStandingsHub();
  const [activeSubView, setActiveSubView] = useState<StandingsSubView>('split');
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [openManualPaste, setOpenManualPaste] = useState(false);
  const [scoutingClubName, setScoutingClubName] = useState<string | null>(null);

  return (
    <div className="max-w-7xl mx-auto w-full flex flex-col gap-5 pb-20">
      <StandingsHeroHeader
        compName={hub.compName}
        groupName={hub.groupName}
        myClubName={hub.myClubName}
        lastUpdated={hub.lastUpdated}
        syncing={hub.syncing}
        toast={hub.toast}
        myRow={hub.myRow}
        standingsCount={hub.standings.length}
        zones={hub.zones}
        onQuickRefresh={() => void hub.handleQuickRefresh()}
        onOpenConfig={() => {
          setOpenManualPaste(false);
          setShowConfigModal(true);
        }}
        onOpenManualPaste={() => {
          setOpenManualPaste(true);
          setShowConfigModal(true);
        }}
        onDismissToast={hub.dismissToast}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200 text-[12px]">
          {SUB_TABS.map(t => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveSubView(t.id)}
                className={`px-3 py-1.5 rounded-md font-medium transition-colors cursor-pointer flex items-center gap-1.5 ${
                  activeSubView === t.id ? 'bg-white text-slate-900 font-semibold shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${activeSubView === t.id ? 'text-[#059669]' : ''}`} />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
          {hub.zones.directPromotion > 0 && (
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Ascenso ({hub.zones.directPromotion})</span>
          )}
          {hub.zones.playoff > 0 && (
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-sky-500" /> Playoff ({hub.zones.playoff})</span>
          )}
          {hub.zones.relegation > 0 && (
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-red-500" /> Descenso ({hub.zones.relegation})</span>
          )}
          <StandingsZoneConfigPopover zones={hub.zones} onSave={hub.handleSaveZones} />
        </div>
      </div>

      {activeSubView === 'split' && (
        <StandingsTableCard
          standings={hub.standings}
          groupMatches={hub.groupMatches}
          seasonPlan={hub.seasonPlan}
          myClubName={hub.myClubName}
          teamId={hub.activeTeam?.id}
          zones={hub.zones}
          onInspectClub={setScoutingClubName}
          onTriggerSync={() => void hub.handleQuickRefresh()}
        />
      )}

      {activeSubView === 'matchday' && (
        <GroupMatchdayPanel
          standings={hub.standings}
          groupMatches={hub.groupMatches}
          seasonPlan={hub.seasonPlan}
          myClubName={hub.myClubName}
          zones={hub.zones}
          teamId={hub.activeTeam?.id}
          onInspectClub={setScoutingClubName}
          onTriggerSync={() => void hub.handleQuickRefresh()}
        />
      )}

      {activeSubView === 'projection' && (
        <LeagueProjectionPanel
          standings={hub.standings}
          groupMatches={hub.groupMatches}
          myClubName={hub.myClubName}
          zones={hub.zones}
          seasonPlan={hub.seasonPlan}
          teamId={hub.activeTeam?.id}
          onInspectClub={setScoutingClubName}
          onTriggerSync={() => void hub.handleQuickRefresh()}
        />
      )}

      {activeSubView === 'runin' && (
        <div className="flex flex-col gap-5">
          <DirectRivalsRunInPanel
            standings={hub.standings}
            groupMatches={hub.groupMatches}
            seasonPlan={hub.seasonPlan}
            myClubName={hub.myClubName}
            teamId={hub.activeTeam?.id}
            onInspectClub={setScoutingClubName}
            onTriggerSync={() => void hub.handleQuickRefresh()}
          />
          <LeagueCalendarPanel seasonPlan={hub.seasonPlan} myClubName={hub.myClubName} teamId={hub.activeTeam?.id} />
        </div>
      )}

      <RfafSyncModal
        isOpen={showConfigModal}
        onClose={() => {
          setShowConfigModal(false);
          setOpenManualPaste(false);
        }}
        initialTab="standings"
        defaultOpenManual={openManualPaste}
        onCalendarUpdated={() => void hub.loadCompetitionContext()}
      />

      <RivalScoutingModal
        isOpen={Boolean(scoutingClubName)}
        onClose={() => setScoutingClubName(null)}
        teamId={hub.activeTeam?.id}
        teamName={hub.activeTeam?.name}
        initialRivalName={scoutingClubName || undefined}
        matches={hub.teamMatches}
      />
    </div>
  );
};
