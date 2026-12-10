import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePwaInstall } from '../../../hooks/usePwaInstall';
import {
  dismissPwaBannerFor14Days,
  isPwaBannerDismissed,
} from '../../../infrastructure/repositories/pwaPreferenceRepository';
import { PwaInstallModal } from './PwaInstallModal';

export const PwaInstallBanner: React.FC = () => {
  const { isInstalled, canPromptNative, isIos, triggerInstall } = usePwaInstall();
  const [dismissed, setDismissed] = useState<boolean>(() => isPwaBannerDismissed());
  const [showGuideModal, setShowGuideModal] = useState(false);

  if (isInstalled || dismissed) return null;

  const handleInstallClick = async () => {
    const res = await triggerInstall();
    if (res === 'manual') {
      setShowGuideModal(true);
    }
  };

  const handleDismiss = () => {
    dismissPwaBannerFor14Days();
    setDismissed(true);
  };

  return (
    <>
      <div className="bg-emerald-50/75 border border-emerald-200 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-white border border-emerald-200 flex items-center justify-center text-[#059669] shrink-0">
            <Smartphone className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-[12.5px] font-semibold text-slate-900 truncate">
              Instala AM Manager en tu móvil, tablet u ordenador
            </p>
            <p className="text-[11px] text-slate-600 truncate">
              Ábrela a pantalla completa como app nativa a pie de campo y siempre actualizada.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => void handleInstallClick()}
            className="h-8 px-3 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Instalar App</span>
          </button>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Ocultar aviso durante 14 días"
            title="Ocultar durante 14 días"
            className="h-8 w-8 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-emerald-100/70 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <PwaInstallModal
        isOpen={showGuideModal}
        onClose={() => setShowGuideModal(false)}
        canPromptNative={canPromptNative}
        isIos={isIos}
        isInstalled={isInstalled}
        onTriggerNativeInstall={triggerInstall}
      />
    </>
  );
};
