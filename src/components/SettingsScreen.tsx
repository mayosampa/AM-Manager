import React, { useEffect, useState } from 'react';
import { BarChart3, Building2, Settings2, Shield, Trophy, UserCheck } from 'lucide-react';
import type { WorkspaceMode } from '../infrastructure/repositories/workspacePreferenceRepository';
import { SettingsTeamTab } from '../features/settings/components/SettingsTeamTab';
import { SettingsCompetitionTab } from '../features/settings/components/SettingsCompetitionTab';
import { SettingsPerformanceTab } from '../features/settings/components/SettingsPerformanceTab';
import { SettingsCoordinatorClubTab } from '../features/settings/components/SettingsCoordinatorClubTab';
import { ClubWorkspaceSection } from '../features/club/components/ClubWorkspaceSection';
import { AccountLegalSection } from '../features/settings/components/AccountLegalSection';
import { SupportContactCard } from '../features/support/components/SupportContactCard';
import { LegalDocType, LegalModals } from '../features/legal/components/LegalModals';

interface SettingsScreenProps {
  workspaceMode?: WorkspaceMode;
  onTeamCreatedSwitchToCoach?: () => void;
}

type CoachSettingsTab = 'team' | 'competition' | 'performance' | 'club-account';
type CoordinatorSettingsTab = 'club' | 'account';

const COACH_TABS: Array<{ id: CoachSettingsTab; label: string; icon: React.FC<{ className?: string }> }> = [
  { id: 'team', label: 'Equipo', icon: Shield },
  { id: 'competition', label: 'Competición y Disciplina', icon: Trophy },
  { id: 'performance', label: 'Rendimiento y Tareas', icon: BarChart3 },
  { id: 'club-account', label: 'Club y Cuenta', icon: UserCheck },
];

const COORDINATOR_TABS: Array<{ id: CoordinatorSettingsTab; label: string; icon: React.FC<{ className?: string }> }> = [
  { id: 'club', label: 'Club', icon: Building2 },
  { id: 'account', label: 'Mi Cuenta', icon: UserCheck },
];

export function SettingsScreen({
  workspaceMode = 'coach',
  onTeamCreatedSwitchToCoach,
}: SettingsScreenProps = {}) {
  const [coachTab, setCoachTab] = useState<CoachSettingsTab>('team');
  const [coordTab, setCoordTab] = useState<CoordinatorSettingsTab>('club');
  const [legalTab, setLegalTab] = useState<LegalDocType | null>(null);

  useEffect(() => {
    if (workspaceMode === 'coordinator') setCoordTab('club');
    else setCoachTab('team');
  }, [workspaceMode]);

  return (
    <div className="max-w-5xl mx-auto w-full pb-20 space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        <div className="px-5 py-4 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0">
            <Settings2 className="w-4.5 h-4.5 text-[#059669]" />
          </div>
          <div>
            <h1 className="text-[19px] font-bold text-slate-900 tracking-tight">
              {workspaceMode === 'coordinator' ? 'Configuración de Coordinación' : 'Configuración'}
            </h1>
            <p className="text-[12px] text-slate-500">
              {workspaceMode === 'coordinator'
                ? 'Gestiona tu club, código de invitación y privacidad de cuenta.'
                : 'Identidad del equipo, reglas competitivas, métricas visibles en Rendimiento y tu cuenta.'}
            </p>
          </div>
        </div>

        <div className="px-4 sm:px-5 pb-3 flex flex-wrap gap-1.5 border-t border-slate-100 pt-3 bg-slate-50/60">
          {workspaceMode === 'coordinator'
            ? COORDINATOR_TABS.map(tab => {
                const IconComp = tab.icon;
                const active = coordTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setCoordTab(tab.id)}
                    className={`h-8 px-3 rounded-lg text-[12px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                      active
                        ? 'bg-white text-[#059669] border border-emerald-200 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-white/70 border border-transparent'
                    }`}
                  >
                    <IconComp className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })
            : COACH_TABS.map(tab => {
                const IconComp = tab.icon;
                const active = coachTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setCoachTab(tab.id)}
                    className={`h-8 px-3 rounded-lg text-[12px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                      active
                        ? 'bg-white text-[#059669] border border-emerald-200 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-white/70 border border-transparent'
                    }`}
                  >
                    <IconComp className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
        </div>
      </div>

      {workspaceMode === 'coordinator' ? (
        coordTab === 'club' ? (
          <SettingsCoordinatorClubTab onTeamCreated={onTeamCreatedSwitchToCoach} />
        ) : (
          <div className="space-y-5">
            <AccountLegalSection />
            <SupportContactCard variant="settings" onOpenLegal={setLegalTab} />
          </div>
        )
      ) : (
        <>
          {coachTab === 'team' && <SettingsTeamTab />}
          {coachTab === 'competition' && <SettingsCompetitionTab />}
          {coachTab === 'performance' && <SettingsPerformanceTab />}
          {coachTab === 'club-account' && (
            <div className="space-y-5">
              <ClubWorkspaceSection />
              <AccountLegalSection />
              <SupportContactCard variant="settings" onOpenLegal={setLegalTab} />
            </div>
          )}
        </>
      )}
      <LegalModals isOpen={legalTab !== null} initialTab={legalTab || 'terms'} onClose={() => setLegalTab(null)} />
    </div>
  );
}
