import { useEffect, useRef, useState } from 'react';
import { AmBrandLogo } from '../shared/ui/AmBrandLogo';
import { LegalDocType, LegalModals } from '../features/legal/components/LegalModals';
import { CookieConsentBanner } from '../features/legal/components/CookieConsentBanner';
import { usePwaInstall } from '../hooks/usePwaInstall';
import { PwaInstallModal } from '../features/pwa/components/PwaInstallModal';
import { LoginHeroSection } from '../features/landing/components/LoginHeroSection';
import { LandingCoreWorkflowPreview } from '../features/landing/components/LandingCoreWorkflowPreview';
import { LandingClubCoordinationSection } from '../features/landing/components/LandingClubCoordinationSection';
import { LandingAllModulesGuide } from '../features/landing/components/LandingAllModulesGuide';
import { SupportContactCard } from '../features/support/components/SupportContactCard';
import type { PublicAuthTab } from '../features/auth/components/PublicAuthCard';
import type { CoachRole } from '../services/userProfileService';

export interface LoginProps {
  initialAuthMode?: PublicAuthTab;
  onAuthModeChange?: (mode: PublicAuthTab) => void;
  onBackToLanding?: () => void;
  onGoToRegister?: () => void;
}

const TOP_NAV_LINKS = [
  { href: '#flujo-principal', label: 'Flujo Principal' },
  { href: '#coordinacion-club', label: 'Coordinación de Club' },
  { href: '#todos-los-apartados', label: 'Todos los Apartados' },
  { href: '#instalar-app', label: 'Instalar App' },
  { href: '#soporte', label: 'Soporte' },
];

export function Login({ initialAuthMode = 'login', onAuthModeChange }: LoginProps) {
  const [authTab, setAuthTab] = useState<PublicAuthTab>(initialAuthMode);
  const [initialRegisterRole, setInitialRegisterRole] = useState<CoachRole | undefined>(undefined);
  const [legalTab, setLegalTab] = useState<LegalDocType | null>(null);
  const [showPwaModal, setShowPwaModal] = useState(false);
  const emailInputRef = useRef<HTMLInputElement | null>(null);
  const { isInstalled, canPromptNative, isIos, triggerInstall } = usePwaInstall();

  useEffect(() => {
    setAuthTab(initialAuthMode);
  }, [initialAuthMode]);

  const handleChangeTab = (next: PublicAuthTab) => {
    setAuthTab(next);
    onAuthModeChange?.(next);
  };

  const focusAuthCard = (tab: PublicAuthTab = 'login', role?: CoachRole) => {
    setInitialRegisterRole(role);
    handleChangeTab(tab);
    const el = document.getElementById('acceso');
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => emailInputRef.current?.focus(), 260);
  };

  const focusClubRegister = () => {
    focusAuthCard('register', 'coordinador');
  };

  const handleClickInstallApp = async () => {
    const res = await triggerInstall();
    if (res === 'manual') setShowPwaModal(true);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 font-sans flex flex-col">
      <header
        className="fixed top-0 inset-x-0 z-50 bg-white/95 backdrop-blur-sm border-b border-slate-200"
        style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
      >
        <div className="max-w-6xl mx-auto h-16 px-4 sm:px-6 flex items-center justify-between gap-4">
          <a href="#acceso" className="shrink-0" aria-label="AM Manager Inicio">
            <AmBrandLogo variant="light" size="md" showText={true} />
          </a>

          <nav className="hidden md:flex items-center gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200/80" aria-label="Secciones de portada">
            {TOP_NAV_LINKS.map(link => (
              <a
                key={link.href}
                href={link.href}
                className="px-3 py-1.5 rounded-md text-[12.5px] font-medium text-slate-600 hover:text-slate-900 hover:bg-white transition-colors"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <button
            type="button"
            onClick={() => focusAuthCard('login')}
            className="h-9 px-4 rounded-md bg-[#059669] hover:bg-[#047857] text-white text-[13px] font-semibold transition-colors cursor-pointer shrink-0"
          >
            Entrar
          </button>
        </div>
      </header>

      <main className="flex-1">
        <LoginHeroSection
          authTab={authTab}
          onChangeAuthTab={handleChangeTab}
          onOpenLegal={setLegalTab}
          emailInputRef={emailInputRef}
          isInstalled={isInstalled}
          onClickInstallApp={() => void handleClickInstallApp()}
          initialRegisterRole={initialRegisterRole}
        />
        <LandingCoreWorkflowPreview />
        <LandingClubCoordinationSection onSelectClubRegister={focusClubRegister} />
        <LandingAllModulesGuide onFocusAccess={() => focusAuthCard('register')} />
        <section id="soporte" className="bg-white border-b border-slate-200 py-12 sm:py-14">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <SupportContactCard variant="landing" onOpenLegal={setLegalTab} />
          </div>
        </section>
      </main>

      <footer className="bg-white border-t border-slate-200 py-8 pb-16 sm:pb-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-[12px] text-slate-500">
          <div className="flex items-center gap-3">
            <AmBrandLogo variant="light" size="sm" showText={true} />
            <span className="text-slate-300">·</span>
            <span className="font-mono text-slate-600">ammanager.es</span>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <a href="#soporte" className="hover:text-slate-900">Soporte</a>
            <button type="button" onClick={() => setLegalTab('terms')} className="hover:text-slate-900 cursor-pointer">Aviso Legal</button>
            <button type="button" onClick={() => setLegalTab('privacy')} className="hover:text-slate-900 cursor-pointer">Política de Privacidad</button>
            <button type="button" onClick={() => setLegalTab('dpa')} className="hover:text-slate-900 cursor-pointer">Contrato DPA (Art. 28)</button>
            <button type="button" onClick={() => setLegalTab('cookies')} className="hover:text-slate-900 cursor-pointer">Política de Cookies</button>
          </div>
        </div>
      </footer>

      <PwaInstallModal
        isOpen={showPwaModal}
        onClose={() => setShowPwaModal(false)}
        canPromptNative={canPromptNative}
        isIos={isIos}
        isInstalled={isInstalled}
        onTriggerNativeInstall={triggerInstall}
      />
      <LegalModals isOpen={legalTab !== null} initialTab={legalTab || 'terms'} onClose={() => setLegalTab(null)} />
      <CookieConsentBanner />
    </div>
  );
}
