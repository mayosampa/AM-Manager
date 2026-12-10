import React, { useEffect, useState } from 'react';
import { Check, ClipboardCheck, Cookie, Download, FileText, Loader2, LogOut, Save, ShieldCheck, Smartphone, Trash2, User } from 'lucide-react';
import { supabase } from '../../../services/supabase';
import { performCleanLogout } from '../../../services/authSession';
import { loadCurrentCoachProfile, saveCurrentCoachProfile } from '../../../services/userProfileService';
import { LegalDocType, LegalModals } from '../../legal/components/LegalModals';
import { GdprEraseModal } from '../../legal/components/GdprEraseModal';
import { usePwaInstall } from '../../../hooks/usePwaInstall';
import { PwaInstallModal } from '../../pwa/components/PwaInstallModal';
import {
  checkIsMultiUserClubMember,
  deleteAllUserDataAndLogout,
  exportAllUserDataAsJson,
} from '../../legal/services/gdprAccountService';

export const AccountLegalSection: React.FC = () => {
  const [userEmail, setUserEmail] = useState<string>('');
  const [fullName, setFullName] = useState<string>('');
  const [savingName, setSavingName] = useState(false);
  const [nameSaved, setNameSaved] = useState(false);
  const [hasSharedClubAccess, setHasSharedClubAccess] = useState<boolean>(false);
  const [legalTab, setLegalTab] = useState<LegalDocType | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const [exportingJson, setExportingJson] = useState(false);
  const [showEraseModal, setShowEraseModal] = useState(false);
  const [erasing, setErasing] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [eraseError, setEraseError] = useState<string | null>(null);
  const [showPwaModal, setShowPwaModal] = useState(false);
  const { isInstalled, canPromptNative, isIos, triggerInstall } = usePwaInstall();

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data?.user?.email) setUserEmail(data.user.email);
    }).catch(() => {});
    loadCurrentCoachProfile().then(p => {
      if (p?.fullName) setFullName(p.fullName);
    }).catch(() => {});
    checkIsMultiUserClubMember().then(setHasSharedClubAccess).catch(() => {});
  }, []);

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || savingName) return;
    setSavingName(true);
    setStatusMsg(null);
    try {
      await saveCurrentCoachProfile({ fullName: fullName.trim() });
      setNameSaved(true);
      setTimeout(() => setNameSaved(false), 2500);
    } catch (err: any) {
      setStatusMsg({ type: 'err', text: err?.message || 'No se pudo actualizar tu nombre.' });
    } finally {
      setSavingName(false);
    }
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try { await performCleanLogout(); } finally { setLoggingOut(false); }
  };

  const handleExportJson = async () => {
    setExportingJson(true);
    setStatusMsg(null);
    try {
      await exportAllUserDataAsJson();
      setStatusMsg({ type: 'ok', text: 'Copia completa en JSON descargada (Portabilidad Art. 20 RGPD).' });
    } catch (err: any) {
      setStatusMsg({ type: 'err', text: err?.message || 'No se pudieron exportar tus datos.' });
    } finally { setExportingJson(false); }
  };

  const handleConfirmErase = async () => {
    setErasing(true);
    setEraseError(null);
    try { await deleteAllUserDataAndLogout(); }
    catch (err: any) { setEraseError(err?.message || 'No se pudieron eliminar tus datos.'); }
    finally { setErasing(false); }
  };

  return (
    <>
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#059669]" />
            <h2 className="text-[13px] font-bold text-slate-900">Mi Cuenta y Privacidad (RGPD)</h2>
          </div>
          {userEmail && <span className="text-[11px] font-mono text-slate-500">{userEmail}</span>}
        </div>

        <div className="p-5 space-y-5">
          {statusMsg && (
            <div className={`px-3 py-2 rounded-md text-[12px] border ${statusMsg.type === 'ok' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-red-50 border-red-200 text-red-700'}`}>
              {statusMsg.text}
            </div>
          )}

          <form onSubmit={handleSaveName} className="space-y-1.5">
            <label className="text-[12px] font-semibold text-slate-700 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-slate-400" />
              <span>Nombre del técnico</span>
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={fullName}
                onChange={e => setFullName(e.target.value)}
                placeholder="Tu nombre visible en el club y en informes"
                className="flex-1 h-9 bg-white border border-slate-300 rounded-lg px-3 text-[13px] text-slate-900 focus:border-[#059669] focus:outline-none"
              />
              <button
                type="submit"
                disabled={savingName || !fullName.trim()}
                className="h-9 px-3.5 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {savingName ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : nameSaved ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
                <span>{nameSaved ? 'Guardado' : 'Guardar nombre'}</span>
              </button>
            </div>
          </form>

          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => setLegalTab('terms')} className="h-8 px-3 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-[12px] flex items-center gap-1.5 cursor-pointer">
                <FileText className="w-3.5 h-3.5 text-slate-500" /> Aviso Legal y Condiciones
              </button>
              <button type="button" onClick={() => setLegalTab('privacy')} className="h-8 px-3 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-[12px] flex items-center gap-1.5 cursor-pointer">
                <ShieldCheck className="w-3.5 h-3.5 text-[#059669]" /> Política de Privacidad
              </button>
              <button type="button" onClick={() => setLegalTab('dpa')} className="h-8 px-3 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-[12px] flex items-center gap-1.5 cursor-pointer">
                <ClipboardCheck className="w-3.5 h-3.5 text-emerald-700" /> Encargo (DPA Art. 28)
              </button>
              <button type="button" onClick={() => setLegalTab('cookies')} className="h-8 px-3 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-[12px] flex items-center gap-1.5 cursor-pointer">
                <Cookie className="w-3.5 h-3.5 text-slate-500" /> Política de Cookies
              </button>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="h-8 px-3.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-[12px] font-medium flex items-center justify-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-50"
            >
              <LogOut className="w-3.5 h-3.5 text-slate-500" />
              <span>{loggingOut ? 'Cerrando sesión…' : 'Cerrar Sesión'}</span>
            </button>
          </div>

          <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              {!isInstalled && (
                <button
                  type="button"
                  onClick={async () => { const res = await triggerInstall(); if (res === 'manual') setShowPwaModal(true); }}
                  className="h-8 px-3.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-[12px] font-medium flex items-center gap-1.5 cursor-pointer"
                >
                  <Smartphone className="w-3.5 h-3.5 text-[#059669]" />
                  <span>Instalar aplicación en este dispositivo</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleExportJson}
                disabled={exportingJson}
                className="h-8 px-3.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 text-[12px] font-medium flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {exportingJson ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                <span>Exportar todos mis datos (JSON · Art. 20)</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => { setEraseError(null); setShowEraseModal(true); }}
              className="h-8 px-3.5 rounded-lg bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 text-[12px] font-medium flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Eliminar cuenta y datos (Art. 17)</span>
            </button>
          </div>
        </div>
      </section>

      <PwaInstallModal isOpen={showPwaModal} onClose={() => setShowPwaModal(false)} canPromptNative={canPromptNative} isIos={isIos} isInstalled={isInstalled} onTriggerNativeInstall={triggerInstall} />
      <LegalModals isOpen={legalTab !== null} initialTab={legalTab || 'terms'} onClose={() => setLegalTab(null)} />
      <GdprEraseModal
        isOpen={showEraseModal}
        hasSharedClubAccess={hasSharedClubAccess}
        deleting={erasing}
        error={eraseError}
        onClose={() => setShowEraseModal(false)}
        onConfirm={handleConfirmErase}
      />
    </>
  );
};
