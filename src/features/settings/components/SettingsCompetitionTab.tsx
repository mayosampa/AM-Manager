import React, { useState } from 'react';
import { Trophy } from 'lucide-react';
import { useTeam } from '../../../context/TeamContext';
import { CompetitionLinkStatusCard } from '../../rfaf/components/CompetitionLinkStatusCard';
import { RfafSyncModal } from '../../rfaf/components/RfafSyncModal';
import { DisciplineRulesSection } from '../../discipline/components/DisciplineRulesSection';

export const SettingsCompetitionTab: React.FC = () => {
  const { teamSettings, updateTeamSettings } = useTeam();
  const [showRfafModal, setShowRfafModal] = useState(false);

  return (
    <div className="space-y-5">
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex items-center gap-2">
          <Trophy className="w-4 h-4 text-[#059669]" />
          <div>
            <h2 className="text-[13px] font-bold text-slate-900">Vínculo con Competición Oficial</h2>
            <p className="text-[11px] text-slate-500">
              Conecta el grupo oficial de tu equipo para sincronizar calendario, clasificación y clubes rivales.
            </p>
          </div>
        </div>
        <div className="p-5">
          <CompetitionLinkStatusCard onOpenModal={() => setShowRfafModal(true)} />
        </div>
      </section>

      <DisciplineRulesSection
        value={teamSettings.disciplineRules}
        onChange={nextRules => void updateTeamSettings({ disciplineRules: nextRules })}
      />

      {showRfafModal && <RfafSyncModal onClose={() => setShowRfafModal(false)} />}
    </div>
  );
};
