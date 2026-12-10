import React, { useState } from 'react';
import { CheckCircle2, Download, Monitor, PlusSquare, Share, Smartphone, X } from 'lucide-react';
import { AmBrandLogo } from '../../../shared/ui/AmBrandLogo';

interface PwaInstallModalProps {
  isOpen: boolean;
  onClose: () => void;
  canPromptNative: boolean;
  isIos: boolean;
  isInstalled: boolean;
  onTriggerNativeInstall: () => Promise<'accepted' | 'dismissed' | 'manual'>;
}

export const PwaInstallModal: React.FC<PwaInstallModalProps> = ({
  isOpen,
  onClose,
  canPromptNative,
  isIos,
  isInstalled,
  onTriggerNativeInstall,
}) => {
  const [installing, setInstalling] = useState(false);

  if (!isOpen) return null;

  const handleNativeClick = async () => {
    setInstalling(true);
    try {
      const result = await onTriggerNativeInstall();
      if (result === 'accepted') onClose();
    } finally {
      setInstalling(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[120] bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="pwa-modal-title"
        onClick={e => e.stopPropagation()}
        className="w-full max-w-md bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <AmBrandLogo size="sm" showText={false} />
            <div className="min-w-0">
              <h3 id="pwa-modal-title" className="text-[14px] font-bold text-slate-900 truncate">
                Instalar AM Manager
              </h3>
              <p className="text-[11px] text-slate-500">Acceso directo a pantalla completa en tu dispositivo</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar guía de instalación"
            className="p-1.5 rounded-md text-slate-400 hover:text-slate-900 hover:bg-slate-200/60 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-[13px] text-slate-700">
          {isInstalled ? (
            <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-center gap-2.5 font-medium">
              <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0" />
              <span>AM Manager ya está instalada y ejecutándose como aplicación.</span>
            </div>
          ) : canPromptNative ? (
            <div className="space-y-3">
              <p className="text-slate-600 leading-relaxed">
                Tu navegador admite la instalación directa en 1 clic. Añádela a tu pantalla de inicio o escritorio para abrirla al instante sin barras del navegador.
              </p>
              <button
                type="button"
                disabled={installing}
                onClick={() => void handleNativeClick()}
                className="w-full h-10 rounded-lg bg-[#059669] hover:bg-[#047857] text-white font-semibold text-[13px] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Download className="w-4 h-4" />
                <span>{installing ? 'Iniciando instalador...' : 'Instalar AM Manager ahora'}</span>
              </button>
            </div>
          ) : isIos ? (
            <div className="space-y-3">
              <p className="text-[12.5px] text-slate-600 leading-relaxed">
                En <strong>iPhone y iPad (Safari)</strong> instala la aplicación en 2 pasos rápidos:
              </p>
              <div className="space-y-2">
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-emerald-100 text-[#059669] font-bold text-[12px] flex items-center justify-center shrink-0">1</span>
                  <div className="text-[12.5px]">
                    <span className="font-semibold text-slate-900 inline-flex items-center gap-1.5">
                      Pulsa <Share className="w-3.5 h-3.5 text-[#059669]" /> «Compartir»
                    </span>
                    <p className="text-slate-500 text-[11.5px] mt-0.5">En la barra inferior o superior de Safari.</p>
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-emerald-100 text-[#059669] font-bold text-[12px] flex items-center justify-center shrink-0">2</span>
                  <div className="text-[12.5px]">
                    <span className="font-semibold text-slate-900 inline-flex items-center gap-1.5">
                      Elige <PlusSquare className="w-3.5 h-3.5 text-[#059669]" /> «Añadir a pantalla de inicio»
                    </span>
                    <p className="text-slate-500 text-[11.5px] mt-0.5">Confirma pulsando «Añadir» arriba a la derecha.</p>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-[12.5px] text-slate-600 leading-relaxed">
                Instala AM Manager desde tu navegador para abrirla como aplicación independiente:
              </p>
              <div className="space-y-2 text-[12px]">
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-start gap-2.5">
                  <Monitor className="w-4 h-4 text-[#059669] shrink-0 mt-0.5" />
                  <span><strong>Ordenador (Chrome / Edge):</strong> pulsa el icono de instalar en el borde derecho de la barra de direcciones.</span>
                </div>
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-start gap-2.5">
                  <Smartphone className="w-4 h-4 text-[#059669] shrink-0 mt-0.5" />
                  <span><strong>Móvil o Tablet Android:</strong> abre el menú del navegador y selecciona «Instalar aplicación» o «Añadir a pantalla de inicio».</span>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="h-8 px-4 rounded-md bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-[12px] font-semibold cursor-pointer"
          >
            Entendido
          </button>
        </div>
      </div>
    </div>
  );
};
