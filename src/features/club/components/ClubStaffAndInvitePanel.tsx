import React, { useEffect, useState } from 'react';
import { Check, Copy, KeyRound, Loader2, Save, Users } from 'lucide-react';
import {
  formatClubRoleLabel,
  updateClubInviteCode,
  type ClubInfo,
  type ClubMemberItem,
} from '../services/clubService';

interface ClubStaffAndInvitePanelProps {
  club: ClubInfo;
  currentUserId: string | null;
  members: ClubMemberItem[];
  onRefresh: () => Promise<void>;
}

export const ClubStaffAndInvitePanel: React.FC<ClubStaffAndInvitePanelProps> = ({
  club,
  currentUserId,
  members,
  onRefresh,
}) => {
  const [codeDraft, setCodeDraft] = useState(club.inviteCode || club.slug || '');
  const [savingCode, setSavingCode] = useState(false);
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    setCodeDraft(club.inviteCode || club.slug || '');
  }, [club.inviteCode, club.slug]);

  const handleCopy = async () => {
    const val = codeDraft.trim();
    if (!val) return;
    await navigator.clipboard.writeText(val).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSaveCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingCode) return;
    setSavingCode(true);
    setFeedback(null);
    try {
      const saved = await updateClubInviteCode(club.id, codeDraft);
      setCodeDraft(saved);
      setFeedback('Código de invitación actualizado.');
      await onRefresh();
    } catch (err: any) {
      setFeedback(err?.message || 'No se pudo actualizar el código.');
    } finally {
      setSavingCode(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-[#059669]" />
            <h3 className="text-[13px] font-bold text-slate-900">Cuerpo Técnico Conectado ({members.length})</h3>
          </div>
        </div>
        <div className="divide-y divide-slate-100">
          {members.map(m => {
            const isSelf = currentUserId && m.userId === currentUserId;
            return (
              <div key={m.userId} className="px-4 py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[12.5px] font-semibold text-slate-900 flex items-center gap-2">
                    <span>{isSelf ? 'Tu cuenta' : `Técnico · ${m.userId.slice(0, 8)}`}</span>
                    {isSelf && (
                      <span className="px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-semibold">
                        Tú
                      </span>
                    )}
                  </div>
                  {m.createdAt && (
                    <div className="text-[10.5px] text-slate-500 font-mono">
                      Alta: {new Date(m.createdAt).toLocaleDateString('es-ES')}
                    </div>
                  )}
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-slate-700 text-[11px] font-semibold shrink-0">
                  {formatClubRoleLabel(m.role)}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-amber-600" />
          <h3 className="text-[13px] font-bold text-slate-900">Gestión del Código de Invitación</h3>
        </div>
        <form onSubmit={handleSaveCode} className="p-4 space-y-3">
          <p className="text-[12px] text-slate-600">
            Comparte este código privado con los entrenadores y analistas de {club.name} para vincularlos al espacio del club.
          </p>
          <div className="flex gap-2">
            <input
              type="text"
              value={codeDraft}
              onChange={e => setCodeDraft(e.target.value.toUpperCase())}
              placeholder="EJ. CD-ALORA-2026"
              className="flex-1 h-9 bg-white border border-slate-300 rounded-md px-3 font-mono text-[13px] font-bold text-slate-900 focus:border-[#059669] focus:outline-none uppercase"
            />
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="h-9 px-3 rounded-md bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-[12px] font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#059669]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copiado' : 'Copiar'}</span>
            </button>
          </div>
          <button
            type="submit"
            disabled={savingCode || codeDraft.trim().length < 4}
            className="w-full h-9 rounded-md bg-[#059669] hover:bg-[#047857] text-white text-[12px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {savingCode ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            <span>Guardar Código de Invitación</span>
          </button>
          {feedback && <p className="text-[11.5px] text-slate-700 bg-slate-50 border border-slate-200 rounded px-3 py-1.5">{feedback}</p>}
        </form>
      </div>
    </div>
  );
};
