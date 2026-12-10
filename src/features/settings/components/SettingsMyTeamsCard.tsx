import React, { useState } from 'react';
import { FolderKanban, Plus, Users } from 'lucide-react';
import { useTeam } from '../../../context/TeamContext';
import { TeamsAdminModal } from '../../../components/TeamsAdminModal';

export const SettingsMyTeamsCard: React.FC = () => {
  const { teams, activeTeamId, selectTeam, createTeam } = useTeam();
  const [showNewTeam, setShowNewTeam] = useState(false);
  const [newTeamName, setNewTeamName] = useState('');
  const [newTeamModality, setNewTeamModality] = useState<'F7' | 'F11'>('F11');
  const [creating, setCreating] = useState(false);
  const [showAdminModal, setShowAdminModal] = useState(false);

  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTeamName.trim() || creating) return;
    setCreating(true);
    try {
      await createTeam(newTeamName.trim(), newTeamModality);
      setNewTeamName('');
      setShowNewTeam(false);
    } finally {
      setCreating(false);
    }
  };

  return (
    <>
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-[#059669]" />
            <h2 className="text-[13px] font-bold text-slate-900">Mis Equipos ({teams.length})</h2>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setShowAdminModal(true)} className="h-8 px-3 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer">
              <FolderKanban className="w-3.5 h-3.5 text-slate-500" /> Administrar
            </button>
            <button type="button" onClick={() => setShowNewTeam(v => !v)} className="h-8 px-3 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer">
              <Plus className="w-3.5 h-3.5" /> Crear equipo
            </button>
          </div>
        </div>

        <div className="p-5 space-y-4">
          {showNewTeam && (
            <form onSubmit={handleCreateTeam} className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 flex flex-col sm:flex-row gap-2.5">
              <input type="text" required value={newTeamName} onChange={e => setNewTeamName(e.target.value)} placeholder="Nombre del nuevo equipo" className="flex-1 h-9 bg-white border border-slate-300 rounded-lg px-3 text-[13px] text-slate-900 focus:border-[#059669] focus:outline-none" />
              <select value={newTeamModality} onChange={e => setNewTeamModality(e.target.value as 'F7' | 'F11')} className="h-9 bg-white border border-slate-300 rounded-lg px-3 text-[12.5px] font-semibold text-slate-800">
                <option value="F11">Fútbol 11 (F11)</option>
                <option value="F7">Fútbol 7 (F7)</option>
              </select>
              <button type="submit" disabled={creating} className="h-9 px-4 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-[12px] font-semibold cursor-pointer">
                {creating ? 'Creando...' : 'Confirmar'}
              </button>
            </form>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {teams.map(team => {
              const active = team.id === activeTeamId;
              return (
                <button key={team.id} type="button" onClick={() => selectTeam(team.id)} className={`p-3 rounded-lg border text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${active ? 'bg-emerald-50/70 border-[#059669]' : 'bg-white border-slate-200 hover:bg-slate-50'}`}>
                  <div className="min-w-0">
                    <div className="text-[13px] font-bold text-slate-900 truncate">{team.name}</div>
                    <div className="text-[11px] text-slate-500 font-mono">{team.modality} · {team.players.length} jugadores</div>
                  </div>
                  {active && <span className="px-2 py-0.5 rounded bg-emerald-100 text-[#059669] text-[10.5px] font-bold shrink-0">Activo</span>}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {showAdminModal && <TeamsAdminModal onClose={() => setShowAdminModal(false)} />}
    </>
  );
};
