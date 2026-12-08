import React, { useState } from 'react';
import { Loader2, Shield, Trash2, Users } from 'lucide-react';
import {
  formatClubRoleLabel,
  manageClubMember,
  type ClubInfo,
  type ClubMemberItem,
  type ClubRole,
  type ClubTeamOverview,
} from '../services/clubService';
import { ClubInviteCodeCard } from './ClubInviteCodeCard';

interface ClubStaffAndInvitePanelProps {
  club: ClubInfo;
  currentUserId: string | null;
  currentUserRole: ClubRole | null;
  members: ClubMemberItem[];
  teams: ClubTeamOverview[];
  onRefresh: () => Promise<void>;
}

const ASSIGNABLE_ROLES: Array<{ value: 'coach' | 'coordinator' | 'analyst'; label: string }> = [
  { value: 'coach', label: 'Entrenador' },
  { value: 'coordinator', label: 'Coordinador' },
  { value: 'analyst', label: 'Analista' },
];

export const ClubStaffAndInvitePanel: React.FC<ClubStaffAndInvitePanelProps> = ({
  club,
  currentUserId,
  currentUserRole,
  members,
  teams,
  onRefresh,
}) => {
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [staffError, setStaffError] = useState<string | null>(null);

  const canManageStaff = currentUserRole === 'owner' || currentUserRole === 'coordinator';

  const handleRoleChange = async (member: ClubMemberItem, nextRole: 'coach' | 'coordinator' | 'analyst') => {
    if (nextRole === member.role || busyUserId) return;
    setBusyUserId(member.userId);
    setStaffError(null);
    try {
      await manageClubMember({ clubId: club.id, targetUserId: member.userId, action: 'role', newRole: nextRole });
      await onRefresh();
    } catch (err: any) {
      setStaffError(err?.message || 'No se pudo cambiar el rol del miembro.');
    } finally {
      setBusyUserId(null);
    }
  };

  const handleRevoke = async (member: ClubMemberItem) => {
    if (busyUserId) return;
    const displayName = member.fullName || `Técnico · ${member.userId.slice(0, 8)}`;
    const confirmed = window.confirm(
      `¿Revocar el acceso de ${displayName} a ${club.name}? Sus datos personales existentes permanecerán aislados de este club.`
    );
    if (!confirmed) return;

    setBusyUserId(member.userId);
    setStaffError(null);
    try {
      await manageClubMember({ clubId: club.id, targetUserId: member.userId, action: 'remove' });
      await onRefresh();
    } catch (err: any) {
      setStaffError(err?.message || 'No se pudo revocar el acceso del miembro.');
    } finally {
      setBusyUserId(null);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-[#059669]" />
            <h3 className="text-[13px] font-bold text-slate-900">Cuerpo Técnico Conectado ({members.length})</h3>
          </div>
        </div>

        {staffError && (
          <div className="mx-4 mt-3 px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-red-700 text-[11.5px]">
            {staffError}
          </div>
        )}

        <div className="divide-y divide-slate-100">
          {members.map(m => {
            const isSelf = Boolean(currentUserId && m.userId === currentUserId);
            const isProtected = m.role === 'owner' || isSelf;
            const directedTeams = teams.filter(t => t.ownerUserId && t.ownerUserId === m.userId);
            const displayName = m.fullName || (isSelf ? 'Tu cuenta' : `Técnico · ${m.userId.slice(0, 8)}`);
            const isBusy = busyUserId === m.userId;

            return (
              <div key={m.userId} className="px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="text-[12.5px] font-semibold text-slate-900 flex flex-wrap items-center gap-1.5">
                    <span className="truncate">{displayName}</span>
                    {isSelf && (
                      <span className="px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-semibold">
                        Tú
                      </span>
                    )}
                    {directedTeams.map(t => (
                      <span
                        key={t.id}
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-slate-700 text-[10px] font-medium"
                      >
                        <Shield className="w-2.5 h-2.5 text-[#059669]" />
                        {t.name}
                      </span>
                    ))}
                  </div>
                  <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-2 mt-0.5">
                    {m.email && <span className="truncate">{m.email}</span>}
                    {m.createdAt && (
                      <span className="font-mono text-[10.5px] text-slate-400">
                        Alta: {new Date(m.createdAt).toLocaleDateString('es-ES')}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {canManageStaff && !isProtected ? (
                    <>
                      <select
                        value={m.role === 'coordinator' || m.role === 'analyst' ? m.role : 'coach'}
                        disabled={isBusy}
                        onChange={e =>
                          void handleRoleChange(m, e.target.value as 'coach' | 'coordinator' | 'analyst')
                        }
                        aria-label={`Rol de ${displayName}`}
                        className="h-7 px-2 rounded-md bg-white border border-slate-200 text-[11px] font-semibold text-slate-700 focus:border-[#059669] focus:outline-none cursor-pointer disabled:opacity-50"
                      >
                        {ASSIGNABLE_ROLES.map(r => (
                          <option key={r.value} value={r.value}>
                            {r.label}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleRevoke(m)}
                        title="Revocar acceso al club"
                        className="h-7 px-2 rounded-md bg-white hover:bg-red-50 border border-slate-200 hover:border-red-200 text-slate-500 hover:text-red-600 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        {isBusy ? <Loader2 className="w-3 h-3 animate-spin" /> : <Trash2 className="w-3 h-3" />}
                        <span className="hidden sm:inline">Revocar</span>
                      </button>
                    </>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-slate-700 text-[11px] font-semibold">
                      {formatClubRoleLabel(m.role)}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <ClubInviteCodeCard club={club} onRefresh={onRefresh} />
    </div>
  );
};
