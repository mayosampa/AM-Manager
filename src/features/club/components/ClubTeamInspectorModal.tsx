import React, { useEffect, useState } from 'react';
import { Calendar, Eye, Shield, Trophy, Users, X } from 'lucide-react';
import type { ClubTeamOverview } from '../domain/clubAnalytics';
import { ClubTeamInspectorTabs, type InspectorTabId } from './ClubTeamInspectorTabs';

interface ClubTeamInspectorModalProps {
  team: ClubTeamOverview | null;
  onClose: () => void;
}

const TABS: Array<{ id: InspectorTabId; label: string; icon: React.FC<{ className?: string }> }> = [
  { id: 'squad', label: 'Plantilla y Bajas', icon: Users },
  { id: 'sessions', label: 'Sesiones y Asistencia', icon: Calendar },
  { id: 'matches', label: 'Partidos y Actas', icon: Shield },
  { id: 'competition', label: 'Competición', icon: Trophy },
];

export const ClubTeamInspectorModal: React.FC<ClubTeamInspectorModalProps> = ({ team, onClose }) => {
  const [activeTab, setActiveTab] = useState<InspectorTabId>('squad');

  useEffect(() => {
    setActiveTab('squad');
  }, [team?.id]);

  useEffect(() => {
    if (!team) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [team, onClose]);

  if (!team) return null;

  return (
    <div
      className="fixed inset-0 z-[130] bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="bg-white border border-slate-200 rounded-xl w-full max-w-4xl max-h-[88vh] flex flex-col shadow-xl overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0">
              <Shield className="w-4 h-4 text-[#059669]" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-[16px] font-bold text-slate-900 truncate">{team.name}</h2>
                <span className="px-1.5 py-0.5 rounded bg-white border border-slate-200 font-mono text-[10.5px] font-semibold text-slate-600">
                  {team.modality}
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-slate-600 text-[10.5px] font-semibold">
                  <Eye className="w-3 h-3" /> Modo solo lectura
                </span>
              </div>
              <p className="text-[11.5px] text-slate-500 mt-0.5">
                {team.coachName ? `Técnico responsable: ${team.coachName} · ` : ''}
                {team.availableCount}/{team.playersCount} disponibles ·{' '}
                {team.attendance30dPct !== null ? `${team.attendance30dPct}% asistencia (30d)` : 'Sin sesiones 30d'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar inspector de equipo"
            className="w-8 h-8 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 pt-3 pb-2 border-b border-slate-200 bg-white flex flex-wrap gap-1.5 shrink-0">
          {TABS.map(tab => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold flex items-center gap-1.5 border transition-colors cursor-pointer ${
                  active
                    ? 'bg-emerald-50 border-emerald-200 text-[#059669]'
                    : 'bg-white border-transparent text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="p-5 overflow-y-auto custom-scrollbar flex-1">
          <ClubTeamInspectorTabs team={team} activeTab={activeTab} />
        </div>
      </div>
    </div>
  );
};
