import React, { useCallback, useEffect, useState } from 'react';
import { ArrowRight, Building2, Eye, Loader2, RefreshCw } from 'lucide-react';
import { useClubMembership } from '../hooks/useClubMembership';
import {
  formatClubRoleLabel,
  getClubDashboardSummary,
  type ClubDashboardSummary,
  type ClubTeamOverview,
} from '../services/clubService';
import { ClubWeekendAgendaCard } from './ClubWeekendAgendaCard';
import { ClubTeamsOverviewGrid } from './ClubTeamsOverviewGrid';
import { ClubStaffAndInvitePanel } from './ClubStaffAndInvitePanel';
import { ClubTeamInspectorModal } from './ClubTeamInspectorModal';
import { ClubCoordinatorAlertsCard } from './ClubCoordinatorAlertsCard';
import { PwaInstallBanner } from '../../pwa/components/PwaInstallBanner';

interface ClubDashboardScreenProps {
  section?: 'overview' | 'teams' | 'staff';
  onOpenClubLibrary?: () => void;
  onOpenTeamsSection?: () => void;
}

export const ClubDashboardScreen: React.FC<ClubDashboardScreenProps> = ({
  section = 'overview',
  onOpenClubLibrary,
  onOpenTeamsSection,
}) => {
  const { membership, isCoordinator, loading: loadingMembership, refresh: refreshMembership } = useClubMembership();
  const [summary, setSummary] = useState<ClubDashboardSummary | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [inspectedTeam, setInspectedTeam] = useState<ClubTeamOverview | null>(null);

  const loadSummary = useCallback(async () => {
    if (!membership.club?.id || !isCoordinator) return;
    setLoadingData(true);
    try {
      const res = await getClubDashboardSummary(membership.club.id, membership.members);
      setSummary(res);
    } catch {
      setSummary(null);
    } finally {
      setLoadingData(false);
    }
  }, [membership.club?.id, membership.members, isCoordinator]);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  if (loadingMembership) {
    return (
      <div className="flex-1 flex items-center justify-center py-20 text-slate-500 text-[13px] gap-2">
        <Loader2 className="w-4 h-4 animate-spin text-[#059669]" />
        <span>Cargando Panel de Club...</span>
      </div>
    );
  }

  if (!membership.club || !isCoordinator) {
    return (
      <div className="max-w-3xl mx-auto bg-white border border-slate-200 rounded-xl p-10 text-center shadow-xs">
        <Building2 className="w-8 h-8 text-slate-400 mx-auto mb-3" />
        <h2 className="text-[16px] font-bold text-slate-900 mb-1">Acceso reservado a Coordinación</h2>
        <p className="text-[13px] text-slate-500">
          El Panel de Club solo está disponible para cuentas con rol de Propietario o Coordinador del club.
        </p>
      </div>
    );
  }

  const handleInspectTeamById = (teamId: string) => {
    const found = (summary?.teams || []).find(t => t.id === teamId) || null;
    if (found) setInspectedTeam(found);
  };

  return (
    <div className="max-w-7xl mx-auto w-full flex flex-col gap-6 pb-20">
      <PwaInstallBanner />
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0">
            <Building2 className="w-5 h-5 text-[#059669]" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-[19px] font-bold text-slate-900 tracking-tight">
                {section === 'teams'
                  ? `Equipos del Club · ${membership.club.name}`
                  : section === 'staff'
                    ? `Cuerpo Técnico · ${membership.club.name}`
                    : `Panel General · ${membership.club.name}`}
              </h1>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[#059669] text-[11px] font-semibold">
                {formatClubRoleLabel(membership.role)}
              </span>
              {section !== 'staff' && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-slate-600 text-[10.5px] font-medium">
                  <Eye className="w-3 h-3" /> Modo solo lectura
                </span>
              )}
            </div>
            <p className="text-[12px] text-slate-500 mt-1">
              {section === 'teams'
                ? 'Inspecciona plantillas, asistencia, sanciones y actas de cada categoría en modo solo lectura.'
                : section === 'staff'
                  ? 'Gestiona técnicos conectados, roles en el club y el código privado de invitación.'
                  : 'Centro de control deportivo: métricas globales, alertas de plantilla y agenda del fin de semana.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void loadSummary()}
          disabled={loadingData}
          className="h-9 px-3.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-[12px] font-semibold flex items-center gap-1.5 cursor-pointer self-start sm:self-center"
        >
          {loadingData ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5 text-[#059669]" />}
          <span>Actualizar datos</span>
        </button>
      </div>

      {section === 'overview' && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <button
              type="button"
              onClick={onOpenTeamsSection}
              className="bg-white hover:bg-emerald-50/40 border border-slate-200 hover:border-emerald-300 rounded-xl p-4 shadow-xs text-left transition-colors cursor-pointer group"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10.5px] font-semibold uppercase tracking-wide text-slate-500 group-hover:text-[#059669]">Equipos del Club</span>
                <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#059669]" />
              </div>
              <div className="font-mono tabular-nums text-[22px] font-bold text-slate-900 mt-0.5">{summary?.teams.length ?? 0}</div>
            </button>
            {[
              { label: 'Jugadores Activos', value: summary?.totalPlayers ?? 0 },
              { label: 'Partidos Registrados', value: summary?.totalMatches ?? 0 },
            ].map(kpi => (
              <div key={kpi.label} className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
                <span className="text-[10.5px] font-semibold uppercase tracking-wide text-slate-500">{kpi.label}</span>
                <div className="font-mono tabular-nums text-[22px] font-bold text-slate-900 mt-0.5">{kpi.value}</div>
              </div>
            ))}
            <button
              type="button"
              onClick={onOpenClubLibrary}
              className="bg-white hover:bg-emerald-50/50 border border-slate-200 hover:border-emerald-300 rounded-xl p-4 shadow-xs text-left transition-colors cursor-pointer group"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10.5px] font-semibold uppercase tracking-wide text-slate-500 group-hover:text-[#059669]">Tareas en Mi Club</span>
                <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#059669] transition-transform group-hover:translate-x-0.5" />
              </div>
              <div className="font-mono tabular-nums text-[22px] font-bold text-slate-900 mt-0.5">{summary?.clubExercisesCount ?? 0}</div>
            </button>
          </div>
          <ClubCoordinatorAlertsCard teams={summary?.teams || []} onInspectTeam={setInspectedTeam} />
          <ClubWeekendAgendaCard upcomingMatches10d={summary?.upcomingMatches10d || []} nextFallbackMatch={summary?.nextFallbackMatch || null} onInspectTeam={handleInspectTeamById} />
        </>
      )}

      {section === 'teams' && <ClubTeamsOverviewGrid teams={summary?.teams || []} onInspectTeam={setInspectedTeam} />}

      {section === 'staff' && (
        <ClubStaffAndInvitePanel
          club={membership.club} currentUserId={membership.userId} currentUserRole={membership.role}
          members={membership.members} teams={summary?.teams || []} onRefresh={refreshMembership}
        />
      )}

      <ClubTeamInspectorModal team={inspectedTeam} onClose={() => setInspectedTeam(null)} />
    </div>
  );
};
