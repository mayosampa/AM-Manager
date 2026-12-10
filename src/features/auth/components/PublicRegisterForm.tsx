import React, { useEffect, useState } from 'react';
import { ArrowRight, Building2, ChevronDown, Loader2 } from 'lucide-react';
import {
  COACH_ROLE_OPTIONS,
  MAIN_CATEGORY_OPTIONS,
  type CoachRole,
  type MainCategory,
} from '../../../services/userProfileService';
import type { LegalDocType } from '../../legal/components/LegalModals';
import { registerCoachOrClubAccount } from '../services/registerAccountService';

interface PublicRegisterFormProps {
  onOpenLegal: (tab: LegalDocType) => void;
  onSwitchToLogin: () => void;
  initialCoachRole?: CoachRole;
}

const INPUT_CLS =
  'block w-full h-9 px-3 border border-slate-300 rounded-md bg-white text-[12.5px] text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#059669]';

export const PublicRegisterForm: React.FC<PublicRegisterFormProps> = ({
  onOpenLegal,
  onSwitchToLogin,
  initialCoachRole,
}) => {
  const [form, setForm] = useState({
    email: '',
    password: '',
    fullName: '',
    birthYear: '',
    clubName: '',
    province: '',
    coachRole: (initialCoachRole || 'primer_entrenador') as CoachRole,
    mainCategory: 'senior_regional' as MainCategory,
  });
  const [showOptional, setShowOptional] = useState(false);
  const [acceptedLegal, setAcceptedLegal] = useState(false);
  const [declaredClubAuth, setDeclaredClubAuth] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (initialCoachRole) {
      setForm(prev => ({ ...prev, coachRole: initialCoachRole }));
    }
  }, [initialCoachRole]);

  const setField = <K extends keyof typeof form>(key: K, val: (typeof form)[K]) =>
    setForm(prev => ({ ...prev, [key]: val }));

  const isClubRole = form.coachRole === 'coordinador';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);
    const result = await registerCoachOrClubAccount({
      ...form,
      acceptedLegal,
      declaredClubAuth,
    });
    setLoading(false);
    if (result.error) setError(result.error);
    if (result.notice) {
      setNotice(result.notice);
      setField('password', '');
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div>
        <label className="block text-[11.5px] font-semibold text-slate-700 mb-1">Nombre y apellidos *</label>
        <input type="text" required value={form.fullName} onChange={e => setField('fullName', e.target.value)} placeholder="Ej: Carlos Mendoza" className={INPUT_CLS} />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div>
          <label className="block text-[11.5px] font-semibold text-slate-700 mb-1">Correo electrónico *</label>
          <input type="email" required value={form.email} onChange={e => setField('email', e.target.value)} placeholder="entrenador@club.com" className={INPUT_CLS} />
        </div>
        <div>
          <label className="block text-[11.5px] font-semibold text-slate-700 mb-1">Contraseña (mín. 8) *</label>
          <input type="password" required minLength={8} value={form.password} onChange={e => setField('password', e.target.value)} placeholder="••••••••" className={INPUT_CLS} />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div>
          <label className="block text-[11.5px] font-semibold text-slate-700 mb-1">Rol / Perfil *</label>
          <select value={form.coachRole} onChange={e => setField('coachRole', e.target.value as CoachRole)} className={INPUT_CLS}>
            {COACH_ROLE_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
        {isClubRole ? (
          <div>
            <label className="block text-[11.5px] font-semibold text-slate-700 mb-1">Nombre del Club *</label>
            <input type="text" required value={form.clubName} onChange={e => setField('clubName', e.target.value)} placeholder="Ej: C.D. Miramar" className={INPUT_CLS} />
          </div>
        ) : (
          <div>
            <label className="block text-[11.5px] font-semibold text-slate-700 mb-1">Categoría *</label>
            <select value={form.mainCategory} onChange={e => setField('mainCategory', e.target.value as MainCategory)} className={INPUT_CLS}>
              {MAIN_CATEGORY_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
        )}
      </div>

      {isClubRole && (
        <div className="flex items-start gap-2 p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-[11.5px] text-emerald-900 leading-snug">
          <Building2 className="w-4 h-4 text-[#059669] shrink-0 mt-0.5" />
          <span>Perfil de Club / Coordinación: acceso al Panel de Club para supervisar equipos, agenda y cuerpo técnico.</span>
        </div>
      )}

      <button type="button" onClick={() => setShowOptional(v => !v)} className="text-[11.5px] font-medium text-slate-500 hover:text-slate-800 inline-flex items-center gap-1 cursor-pointer">
        <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showOptional ? 'rotate-180' : ''}`} />
        <span>{isClubRole ? 'Datos opcionales (provincia, año)' : 'Datos opcionales (club, provincia, año)'}</span>
      </button>

      {showOptional && (
        <div className={`grid grid-cols-1 ${isClubRole ? 'sm:grid-cols-2' : 'sm:grid-cols-3'} gap-2 p-2.5 rounded-lg bg-slate-50 border border-slate-200`}>
          {!isClubRole && <input type="text" value={form.clubName} onChange={e => setField('clubName', e.target.value)} placeholder="Ej: C.D. Miramar" className={INPUT_CLS} />}
          <input type="text" value={form.province} onChange={e => setField('province', e.target.value)} placeholder="Provincia" className={INPUT_CLS} />
          <input type="number" min={1940} max={2010} value={form.birthYear} onChange={e => setField('birthYear', e.target.value)} placeholder="Año nac." className={INPUT_CLS} />
        </div>
      )}

      <div className="space-y-2 pt-1">
        <label className="flex items-start gap-2 text-[11px] text-slate-600 leading-snug cursor-pointer select-none">
          <input type="checkbox" checked={acceptedLegal} onChange={e => setAcceptedLegal(e.target.checked)} className="mt-0.5 accent-[#059669] rounded cursor-pointer shrink-0" />
          <span>
            Acepto las{' '}
            <button type="button" onClick={() => onOpenLegal('terms')} className="text-[#059669] hover:underline font-medium cursor-pointer">Condiciones de Uso</button>,{' '}
            <button type="button" onClick={() => onOpenLegal('privacy')} className="text-[#059669] hover:underline font-medium cursor-pointer">Privacidad</button> y el{' '}
            <button type="button" onClick={() => onOpenLegal('dpa')} className="text-[#059669] hover:underline font-medium cursor-pointer">DPA Art. 28</button>.
          </span>
        </label>
        <label className="flex items-start gap-2 text-[11px] text-slate-600 leading-snug cursor-pointer select-none">
          <input type="checkbox" checked={declaredClubAuth} onChange={e => setDeclaredClubAuth(e.target.checked)} className="mt-0.5 accent-[#059669] rounded cursor-pointer shrink-0" />
          <span>Declaro autorización del club para gestionar la plantilla y consentimiento parental (Art. 7 LOPDGDD) si hay menores de 14 años.</span>
        </label>
      </div>

      {error && <div className="p-2 bg-red-50 border border-red-200 rounded-md text-[11.5px] text-red-700">{error}</div>}
      {notice && <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-md text-[11.5px] text-emerald-800">{notice}</div>}

      <button
        type="submit"
        disabled={loading || !acceptedLegal || !declaredClubAuth}
        className="w-full h-9 flex justify-center items-center gap-1.5 px-4 rounded-md text-[13px] font-semibold text-white bg-[#059669] hover:bg-[#047857] disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
      >
        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <><span>Crear mi cuenta gratis</span><ArrowRight className="w-3.5 h-3.5" /></>}
      </button>

      <div className="text-center text-[11.5px] text-slate-500">
        ¿Ya tienes cuenta?{' '}
        <button type="button" onClick={onSwitchToLogin} className="text-[#059669] hover:underline font-semibold cursor-pointer">Iniciar sesión</button>
      </div>
    </form>
  );
};
