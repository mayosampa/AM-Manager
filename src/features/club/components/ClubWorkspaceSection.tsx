import React, { useState } from 'react';
import { Building2, Check, Copy, Loader2, Shield, UserPlus, Users } from 'lucide-react';
import { useClubMembership } from '../hooks/useClubMembership';
import { formatClubRoleLabel, joinClubByCode } from '../services/clubService';

export const ClubWorkspaceSection: React.FC = () => {
  const { membership, loading, isCoordinator, refresh } = useClubMembership();
  const [inviteInput, setInviteInput] = useState('');
  const [joining, setJoining] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteInput.trim() || joining) return;
    setJoining(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const snap = await joinClubByCode(inviteInput);
      setInviteInput('');
      setSuccessMsg(`Te has unido correctamente a ${snap.club?.name || 'tu club'}.`);
      await refresh();
    } catch (err: any) {
      setErrorMsg(err?.message || 'No se pudo validar el código de invitación.');
    } finally {
      setJoining(false);
    }
  };

  const handleCopyCode = async () => {
    const code = membership.club?.inviteCode || membership.club?.slug || '';
    if (!code) return;
    await navigator.clipboard.writeText(code).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <section className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-xs">
      <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Building2 className="w-4 h-4 text-[#059669]" />
          <h2 className="text-[13px] font-semibold text-slate-900">🏛️ Espacio de Club</h2>
        </div>
        {membership.club && (
          <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-semibold">
            {formatClubRoleLabel(membership.role)}
          </span>
        )}
      </div>

      <div className="p-5 space-y-4">
        {loading ? (
          <div className="flex items-center gap-2 text-[12px] text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin text-[#059669]" />
            <span>Comprobando membresía del club...</span>
          </div>
        ) : membership.club ? (
          <div className="space-y-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-lg bg-slate-50 border border-slate-200">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0">
                  <Shield className="w-5 h-5 text-[#059669]" />
                </div>
                <div>
                  <h3 className="text-[14px] font-bold text-slate-900">{membership.club.name}</h3>
                  <p className="text-[11.5px] text-slate-600 flex items-center gap-1.5 mt-0.5">
                    <span>Rol: <strong>{formatClubRoleLabel(membership.role)}</strong></span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1 font-mono">
                      <Users className="w-3 h-3 text-slate-400" />
                      {membership.members.length} miembro(s)
                    </span>
                  </p>
                </div>
              </div>

              {isCoordinator && (membership.club.inviteCode || membership.club.slug) && (
                <div className="flex items-center gap-2">
                  <div className="px-3 py-1.5 rounded-md bg-white border border-slate-200 font-mono text-[12px] font-bold text-slate-900">
                    {membership.club.inviteCode || membership.club.slug}
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCopyCode()}
                    className="h-8 px-3 rounded-md bg-[#059669] hover:bg-[#047857] text-white text-[12px] font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? 'Copiado' : 'Copiar código'}</span>
                  </button>
                </div>
              )}
            </div>
            <p className="text-[11.5px] text-slate-500">
              Ya puedes compartir ejercicios en la pestaña <strong>🛡️ Mi Club</strong> de la Biblioteca y en la Pizarra Táctica.
            </p>
          </div>
        ) : (
          <form onSubmit={handleJoin} className="space-y-3">
            <p className="text-[12px] text-slate-600 leading-relaxed">
              ¿Formas parte de un club en AM Manager? Introduce el <strong>Código de Invitación de Club</strong> facilitado por tu coordinador para acceder a la biblioteca compartida de tu club.
            </p>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={inviteInput}
                onChange={e => setInviteInput(e.target.value)}
                placeholder="Ej. CD-ALORA-2026"
                className="flex-1 h-9 bg-white border border-slate-300 rounded-md px-3 text-[13px] font-mono text-slate-900 placeholder:text-slate-400 focus:border-[#059669] focus:outline-none uppercase"
              />
              <button
                type="submit"
                disabled={joining || !inviteInput.trim()}
                className="h-9 px-4 rounded-md bg-[#059669] hover:bg-[#047857] text-white text-[12px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {joining ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <UserPlus className="w-3.5 h-3.5" />}
                <span>Unirse al Club</span>
              </button>
            </div>
          </form>
        )}

        {errorMsg && (
          <p role="alert" className="text-[12px] text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-3 py-2">
            {errorMsg}
          </p>
        )}
        {successMsg && (
          <p className="text-[12px] text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-md px-3 py-2">
            {successMsg}
          </p>
        )}
      </div>
    </section>
  );
};
