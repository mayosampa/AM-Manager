import React, { useEffect, useState } from 'react';
import { Check, Copy, KeyRound, Loader2, RefreshCw, Save } from 'lucide-react';
import {
  regenerateClubInviteCode,
  updateClubInviteCode,
  type ClubInfo,
} from '../services/clubService';

interface ClubInviteCodeCardProps {
  club: ClubInfo;
  onRefresh: () => Promise<void>;
}

export const ClubInviteCodeCard: React.FC<ClubInviteCodeCardProps> = ({ club, onRefresh }) => {
  const [codeDraft, setCodeDraft] = useState(club.inviteCode || club.slug || '');
  const [savingCode, setSavingCode] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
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
    if (savingCode || regenerating) return;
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

  const handleRegenerate = async () => {
    if (regenerating || savingCode) return;
    const ok = window.confirm(
      '¿Regenerar el código de invitación del club? El código anterior dejará de funcionar para nuevas altas.'
    );
    if (!ok) return;

    setRegenerating(true);
    setFeedback(null);
    try {
      const nextCode = await regenerateClubInviteCode(club.id);
      setCodeDraft(nextCode);
      setFeedback('Nuevo código generado correctamente.');
      await onRefresh();
    } catch (err: any) {
      setFeedback(err?.message || 'No se pudo regenerar el código de invitación.');
    } finally {
      setRegenerating(false);
    }
  };

  return (
    <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
      <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center gap-2">
        <KeyRound className="w-4 h-4 text-amber-600" />
        <h3 className="text-[13px] font-bold text-slate-900">Gestión del Código de Invitación</h3>
      </div>
      <form onSubmit={handleSaveCode} className="p-4 space-y-3">
        <p className="text-[12px] text-slate-600">
          Comparte este código privado con los entrenadores y analistas de {club.name} para vincularlos al espacio del club.
        </p>
        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            value={codeDraft}
            onChange={e => setCodeDraft(e.target.value.toUpperCase())}
            placeholder="EJ. CD-ALORA-2026"
            className="flex-1 min-w-[140px] h-9 bg-white border border-slate-300 rounded-md px-3 font-mono text-[13px] font-bold text-slate-900 focus:border-[#059669] focus:outline-none uppercase"
          />
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="h-9 px-3 rounded-md bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-[12px] font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-[#059669]" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copiado' : 'Copiar'}</span>
          </button>
          <button
            type="button"
            onClick={() => void handleRegenerate()}
            disabled={regenerating || savingCode}
            title="Generar un nuevo código automáticamente"
            className="h-9 px-3 rounded-md bg-white hover:bg-amber-50 border border-slate-200 hover:border-amber-200 text-slate-700 hover:text-amber-800 text-[12px] font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {regenerating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5 text-amber-600" />}
            <span>Regenerar código</span>
          </button>
        </div>
        <button
          type="submit"
          disabled={savingCode || regenerating || codeDraft.trim().length < 4}
          className="w-full h-9 rounded-md bg-[#059669] hover:bg-[#047857] text-white text-[12px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          {savingCode ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
          <span>Guardar Código de Invitación</span>
        </button>
        {feedback && <p className="text-[11.5px] text-slate-700 bg-slate-50 border border-slate-200 rounded px-3 py-1.5">{feedback}</p>}
      </form>
    </div>
  );
};
