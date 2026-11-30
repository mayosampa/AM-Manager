import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Loader2 } from 'lucide-react';
import { supabase } from '../services/supabase';
import {
  COACH_ROLE_OPTIONS, CoachRole, MAIN_CATEGORY_OPTIONS, MainCategory, syncUserProfileFromAuthUser,
} from '../services/userProfileService';
import { AmBrandLogo } from '../shared/ui/AmBrandLogo';
import { AmWatermark } from '../shared/ui/AmWatermark';
import { RegisterValueSidebar } from '../features/auth/components/RegisterValueSidebar';
import {
  CURRENT_DPA_VERSION,
  LEGAL_VERSION,
  LegalDocType,
  LegalModals,
} from '../features/legal/components/LegalModals';
import { CookieConsentBanner } from '../features/legal/components/CookieConsentBanner';

export interface RegisterPageProps {
  onBackToLanding: () => void;
  onGoToLogin: () => void;
}

const FIELD_CLS =
  'block w-full h-9 px-3 border border-slate-300 rounded-md bg-white text-[13px] text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#059669]';

export const RegisterPage: React.FC<RegisterPageProps> = ({ onBackToLanding, onGoToLogin }) => {
  const [form, setForm] = useState({
    email: '', password: '', fullName: '', birthYear: '', clubName: '', province: '',
    coachRole: 'primer_entrenador' as CoachRole, mainCategory: 'senior_regional' as MainCategory,
  });
  const [acceptedLegal, setAcceptedLegal] = useState(false);
  const [declaredClubAuth, setDeclaredClubAuth] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [legalTab, setLegalTab] = useState<LegalDocType | null>(null);

  const setField = <K extends keyof typeof form>(key: K, val: (typeof form)[K]) =>
    setForm(prev => ({ ...prev, [key]: val }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (!form.fullName.trim()) { setError('Introduce tu nombre y apellidos para completar el alta.'); return; }
    if (form.password.length < 8) { setError('La contraseña debe tener al menos 8 caracteres.'); return; }
    if (!acceptedLegal) { setError('Debes aceptar las Condiciones de Uso, la Política de Privacidad y el Contrato de Encargo (DPA).'); return; }
    if (!declaredClubAuth) { setError('Debes confirmar la autorización del club y cumplimiento del Art. 7 LOPDGDD sobre menores.'); return; }

    const parsedYear = form.birthYear.trim() ? Number(form.birthYear.trim()) : null;
    if (parsedYear !== null && (!Number.isInteger(parsedYear) || parsedYear < 1940 || parsedYear > 2010)) {
      setError('El año de nacimiento debe situarse entre 1940 y 2010.');
      return;
    }

    setLoading(true);
    try {
      const acceptedAt = new Date().toISOString();
      const { data, error: signUpErr } = await supabase.auth.signUp({
        email: form.email.trim(),
        password: form.password,
        options: {
          emailRedirectTo: window.location.origin,
          data: {
            full_name: form.fullName.trim(),
            birth_year: parsedYear,
            club_name: form.clubName.trim(),
            coach_role: form.coachRole,
            main_category: form.mainCategory,
            province: form.province.trim(),
            accepted_terms_at: acceptedAt,
            terms_version: LEGAL_VERSION,
            club_authorization_declared: true,
            minors_consent_declared: true,
            dpa_version: CURRENT_DPA_VERSION,
            dpa_accepted_at: acceptedAt,
          },
        },
      });
      if (signUpErr) { setError(signUpErr.message); return; }
      if (data?.user && data?.session) {
        await syncUserProfileFromAuthUser(data.user);
      } else {
        setNotice('Cuenta creada correctamente. Revisa tu correo electrónico para confirmar el acceso.');
        setField('password', '');
      }
    } catch {
      setError('Ocurrió un error inesperado al crear la cuenta.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col overflow-hidden">
      <div className="pointer-events-none select-none fixed -right-12 bottom-4 z-0">
        <AmWatermark className="w-[400px] h-[400px] opacity-[0.045] text-slate-900" />
      </div>
      <header className="relative z-10 h-16 border-b border-slate-200 bg-white">
        <div className="max-w-5xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <button type="button" onClick={onBackToLanding} className="cursor-pointer text-left">
            <AmBrandLogo variant="light" size="md" showText={true} />
          </button>
          <div className="flex items-center gap-3 text-[12.5px]">
            <button type="button" onClick={onBackToLanding} className="inline-flex items-center gap-1.5 text-slate-600 hover:text-slate-900 font-medium transition-colors cursor-pointer">
              <ArrowLeft className="w-3.5 h-3.5" /> Volver a la web
            </button>
            <button type="button" onClick={onGoToLogin} className="hidden sm:inline-flex items-center px-3 py-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-medium transition-colors cursor-pointer">
              Ya tengo cuenta · Iniciar sesión
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 pb-20">
        <div className="mb-6 space-y-1.5">
          <span className="inline-flex items-center px-2.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 font-mono text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
            Alta de cuenta de entrenador
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">Crea tu cuenta gratuita en AM Manager</h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          <form onSubmit={handleSubmit} className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-6 shadow-sm space-y-6">
            <div className="space-y-3.5">
              <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-200 pb-2">Bloque A · Credenciales de Acceso</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[12px] font-semibold text-slate-700 mb-1">Correo electrónico *</label>
                  <input type="email" value={form.email} onChange={e => setField('email', e.target.value)} required placeholder="entrenador@club.com" className={FIELD_CLS} />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-slate-700 mb-1">Contraseña (mín. 8 car.) *</label>
                  <input type="password" value={form.password} onChange={e => setField('password', e.target.value)} required minLength={8} placeholder="••••••••" className={FIELD_CLS} />
                </div>
              </div>
            </div>

            <div className="space-y-3.5">
              <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-200 pb-2">Bloque B · Perfil del Entrenador</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[12px] font-semibold text-slate-700 mb-1">Nombre y Apellidos *</label>
                  <input type="text" value={form.fullName} onChange={e => setField('fullName', e.target.value)} required placeholder="Ej: Carlos Mendoza" className={FIELD_CLS} />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-slate-700 mb-1">Año de nacimiento (opc.)</label>
                  <input type="number" min={1940} max={2010} value={form.birthYear} onChange={e => setField('birthYear', e.target.value)} placeholder="Ej: 1992" className={FIELD_CLS} />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-slate-700 mb-1">Club actual (opc.)</label>
                  <input type="text" value={form.clubName} onChange={e => setField('clubName', e.target.value)} placeholder="Ej: C.D. Álora (o Sin equipo)" className={FIELD_CLS} />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-slate-700 mb-1">Provincia (opc.)</label>
                  <input type="text" value={form.province} onChange={e => setField('province', e.target.value)} placeholder="Ej: Málaga" className={FIELD_CLS} />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-slate-700 mb-1">Rol en el cuerpo técnico *</label>
                  <select value={form.coachRole} onChange={e => setField('coachRole', e.target.value as CoachRole)} className={FIELD_CLS}>
                    {COACH_ROLE_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-slate-700 mb-1">Categoría principal *</label>
                  <select value={form.mainCategory} onChange={e => setField('mainCategory', e.target.value as MainCategory)} className={FIELD_CLS}>
                    {MAIN_CATEGORY_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                </div>
              </div>
            </div>

            <div className="space-y-3 pt-1">
              <label className="flex items-start gap-2.5 text-[11.5px] text-slate-600 leading-relaxed cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={acceptedLegal}
                  onChange={e => setAcceptedLegal(e.target.checked)}
                  className="mt-0.5 accent-[#059669] rounded cursor-pointer shrink-0"
                />
                <span>
                  He leído y acepto las{' '}
                  <button type="button" onClick={() => setLegalTab('terms')} className="text-[#059669] hover:underline font-medium cursor-pointer">Condiciones de Uso</button>
                  , la{' '}
                  <button type="button" onClick={() => setLegalTab('privacy')} className="text-[#059669] hover:underline font-medium cursor-pointer">Política de Privacidad</button>
                  {' '}y el{' '}
                  <button type="button" onClick={() => setLegalTab('dpa')} className="text-[#059669] hover:underline font-medium cursor-pointer">Contrato de Encargo de Tratamiento (DPA Art. 28)</button>.
                </span>
              </label>

              <label className="flex items-start gap-2.5 text-[11.5px] text-slate-600 leading-relaxed cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={declaredClubAuth}
                  onChange={e => setDeclaredClubAuth(e.target.checked)}
                  className="mt-0.5 accent-[#059669] rounded cursor-pointer shrink-0"
                />
                <span>
                  Declaro bajo mi responsabilidad contar con autorización del club/entidad para gestionar la plantilla y cumplir con el consentimiento parental del Art. 7 LOPDGDD si trato datos de menores de 14 años.
                </span>
              </label>
            </div>

            {error && <div className="p-2.5 bg-red-50 border border-red-200 rounded-md text-[12px] text-red-700">{error}</div>}
            {notice && <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-md text-[12.5px] text-emerald-800">{notice}</div>}

            <div className="space-y-3 pt-1">
              <button type="submit" disabled={loading || !acceptedLegal || !declaredClubAuth} className="w-full h-10 flex justify-center items-center gap-2 px-4 rounded-md text-[13px] font-semibold text-white bg-[#059669] hover:bg-[#047857] disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer">
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <><span>Crear mi cuenta gratis</span><ArrowRight className="w-4 h-4" /></>}
              </button>
              <div className="text-center text-[12.5px] text-slate-600">
                ¿Ya tienes cuenta?{' '}
                <button type="button" onClick={onGoToLogin} className="text-[#059669] hover:underline font-semibold cursor-pointer">Iniciar sesión</button>
              </div>
            </div>
          </form>

          <div className="lg:col-span-5"><RegisterValueSidebar /></div>
        </div>
      </main>

      <LegalModals isOpen={legalTab !== null} initialTab={legalTab || 'privacy'} onClose={() => setLegalTab(null)} />
      <CookieConsentBanner />
    </div>
  );
};
