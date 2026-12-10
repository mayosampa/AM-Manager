import React from 'react';
import { ArrowDownRight, Building2, CheckCircle2, ClipboardList, Download, Laptop, Smartphone, Tablet } from 'lucide-react';
import type { CoachRole } from '../../../services/userProfileService';
import { AmWatermark } from '../../../shared/ui/AmWatermark';
import type { LegalDocType } from '../../legal/components/LegalModals';
import { PublicAuthCard, type PublicAuthTab } from '../../auth/components/PublicAuthCard';

interface LoginHeroSectionProps {
  authTab: PublicAuthTab;
  onChangeAuthTab: (tab: PublicAuthTab) => void;
  onOpenLegal: (tab: LegalDocType) => void;
  emailInputRef: React.RefObject<HTMLInputElement | null>;
  isInstalled: boolean;
  onClickInstallApp: () => void;
  initialRegisterRole?: CoachRole;
}

export const LoginHeroSection: React.FC<LoginHeroSectionProps> = ({
  authTab,
  onChangeAuthTab,
  onOpenLegal,
  emailInputRef,
  isInstalled,
  onClickInstallApp,
  initialRegisterRole,
}) => {
  return (
    <section className="relative bg-[#F8FAFC] border-b border-slate-200 pt-24 pb-12 sm:pt-28 sm:pb-16 overflow-hidden">
      <div className="pointer-events-none select-none absolute -right-14 top-10 sm:right-4 sm:top-6 z-0">
        <AmWatermark className="w-[340px] h-[340px] sm:w-[420px] sm:h-[420px] opacity-[0.04] text-slate-900" />
      </div>

      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
        <div className="lg:col-span-7 space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold uppercase tracking-wider">
            <span className="w-2 h-2 rounded-full bg-[#059669]" />
            <span>Entrenadores y Coordinación de Clubes</span>
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-slate-900 tracking-tight leading-[1.09]">
            Prepara tus entrenamientos, dirige el partido en directo y coordina todo tu club.
          </h1>

          <p className="text-[15px] sm:text-[16px] text-slate-600 leading-relaxed max-w-2xl">
            Diseña tareas en la pizarra táctica, organiza sesiones, apunta en vivo el partido y obtén el rendimiento automático de tu plantilla, o activa el <strong>Panel de Club</strong> para coordinar todos los equipos de tu entidad desde un mismo sitio.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <a
              href="#flujo-principal"
              className="group bg-white border border-slate-200 hover:border-[#059669] rounded-xl p-3.5 transition-colors flex items-start justify-between gap-2.5 shadow-xs"
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-[#059669] shrink-0">
                  <ClipboardList className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-[13px] font-bold text-slate-900">Espacio Entrenador</div>
                  <div className="text-[11.5px] text-slate-600 leading-snug">Pizarra, sesiones, directo y rendimiento /90&apos;.</div>
                </div>
              </div>
              <ArrowDownRight className="w-4 h-4 text-slate-400 group-hover:text-[#059669] shrink-0 mt-0.5" />
            </a>

            <a
              href="#coordinacion-club"
              className="group bg-white border border-emerald-200 hover:border-[#059669] rounded-xl p-3.5 transition-colors flex items-start justify-between gap-2.5 shadow-xs"
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-[#059669] text-white flex items-center justify-center shrink-0">
                  <Building2 className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-[13px] font-bold text-slate-900">Coordinación de Club</div>
                  <div className="text-[11.5px] text-slate-600 leading-snug">Control multi-equipo, agenda del club y biblioteca común.</div>
                </div>
              </div>
              <ArrowDownRight className="w-4 h-4 text-[#059669] shrink-0 mt-0.5" />
            </a>
          </div>

          <div
            id="instalar-app"
            className="bg-emerald-50/75 border border-emerald-200 rounded-xl p-4 sm:p-5 space-y-3 shadow-xs"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <h2 className="text-[14px] font-bold text-slate-900">
                  Instala AM Manager en tu dispositivo
                </h2>
                <p className="text-[12.5px] text-slate-600 leading-snug">
                  Instala la aplicación en tu móvil, tablet u ordenador para abrirla a pantalla completa, con acceso directo y siempre actualizada.
                </p>
              </div>

              {isInstalled ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-emerald-300 text-[#059669] text-[12px] font-semibold shrink-0 self-start sm:self-center">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Aplicación instalada en este dispositivo</span>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={onClickInstallApp}
                  className="h-9 px-4 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0 self-start sm:self-center shadow-xs"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Instalar aplicación</span>
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] font-medium text-slate-700">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white border border-emerald-200/80">
                <Smartphone className="w-3.5 h-3.5 text-[#059669]" /> Móvil iOS / Android
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white border border-emerald-200/80">
                <Tablet className="w-3.5 h-3.5 text-[#059669]" /> Tablet
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white border border-emerald-200/80">
                <Laptop className="w-3.5 h-3.5 text-[#059669]" /> Ordenador Windows / Mac
              </span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5">
          <PublicAuthCard
            activeTab={authTab}
            onChangeTab={onChangeAuthTab}
            onOpenLegal={onOpenLegal}
            emailInputRef={emailInputRef}
            initialRegisterRole={initialRegisterRole}
          />
        </div>
      </div>
    </section>
  );
};
