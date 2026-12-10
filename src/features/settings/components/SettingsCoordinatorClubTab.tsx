import React, { useState } from 'react';
import { Loader2, Plus, Shield } from 'lucide-react';
import { useTeam } from '../../../context/TeamContext';
import { useClubMembership } from '../../club/hooks/useClubMembership';
import { ClubWorkspaceSection } from '../../club/components/ClubWorkspaceSection';
import { ClubInviteCodeCard } from '../../club/components/ClubInviteCodeCard';

interface SettingsCoordinatorClubTabProps {
  onTeamCreated?: () => void;
}

export const SettingsCoordinatorClubTab: React.FC<SettingsCoordinatorClubTabProps> = ({ onTeamCreated }) => {
  const { teams, createTeam } = useTeam();
  const { membership, refresh } = useClubMembership();
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [teamName, setTeamName] = useState('');
  const [modality, setModality] = useState<'F11' | 'F7'>('F11');
  const [creating, setCreating] = useState(false);

  const handleCreateOwnTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teamName.trim() || creating) return;
    setCreating(true);
    try {
      await createTeam(teamName.trim(), modality);
      setTeamName('');
      setShowCreateForm(false);
      onTeamCreated?.();
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-5">
      <ClubWorkspaceSection />

      {membership.club && (
        <div className="grid grid-cols-1 lg:grid-cols-1">
          <ClubInviteCodeCard club={membership.club} onRefresh={refresh} />
        </div>
      )}

      {teams.length === 0 && (
        <section className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0">
                <Shield className="w-4 h-4 text-slate-600" />
              </div>
              <div>
                <h3 className="text-[13px] font-bold text-slate-900">¿También diriges un equipo propio?</h3>
                <p className="text-[11.5px] text-slate-500 mt-0.5">
                  Si entrenas una categoría además de coordinar el club, crea tu equipo y se activará el conmutador Entrenador | Coordinación.
                </p>
              </div>
            </div>
            {!showCreateForm && (
              <button
                type="button"
                onClick={() => setShowCreateForm(true)}
                className="h-9 px-3.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0 self-start sm:self-center"
              >
                <Plus className="w-3.5 h-3.5 text-[#059669]" />
                <span>Crear un equipo propio</span>
              </button>
            )}
          </div>

          {showCreateForm && (
            <form onSubmit={handleCreateOwnTeam} className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                required
                value={teamName}
                onChange={e => setTeamName(e.target.value)}
                placeholder="Nombre de tu equipo (ej. Juvenil A)"
                className="flex-1 h-9 bg-white border border-slate-300 rounded-lg px-3 text-[13px] text-slate-900 focus:border-[#059669] focus:outline-none"
              />
              <select
                value={modality}
                onChange={e => setModality(e.target.value as 'F11' | 'F7')}
                className="h-9 bg-white border border-slate-300 rounded-lg px-3 text-[12.5px] font-semibold text-slate-800"
              >
                <option value="F11">Fútbol 11 (F11)</option>
                <option value="F7">Fútbol 7 (F7)</option>
              </select>
              <button
                type="submit"
                disabled={creating || !teamName.trim()}
                className="h-9 px-4 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {creating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Crear equipo</span>
              </button>
              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                className="h-9 px-3 rounded-lg bg-white border border-slate-200 text-slate-600 text-[12px] cursor-pointer"
              >
                Cancelar
              </button>
            </form>
          )}
        </section>
      )}
    </div>
  );
};
