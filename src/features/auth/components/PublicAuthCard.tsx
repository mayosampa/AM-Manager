import React, { useEffect, useState } from 'react';
import { Loader2, Lock } from 'lucide-react';
import { supabase } from '../../../services/supabase';
import { syncUserProfileFromAuthUser } from '../../../services/userProfileService';
import type { CoachRole } from '../../../services/userProfileService';
import type { LegalDocType } from '../../legal/components/LegalModals';
import { PublicRegisterForm } from './PublicRegisterForm';

export type PublicAuthTab = 'login' | 'register';

interface PublicAuthCardProps {
  activeTab: PublicAuthTab;
  onChangeTab: (tab: PublicAuthTab) => void;
  onOpenLegal: (tab: LegalDocType) => void;
  emailInputRef?: React.RefObject<HTMLInputElement | null>;
  initialRegisterRole?: CoachRole;
}

export const PublicAuthCard: React.FC<PublicAuthCardProps> = ({
  activeTab,
  onChangeTab,
  onOpenLegal,
  emailInputRef,
  initialRegisterRole,
}) => {
  const [isForgotMode, setIsForgotMode] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setIsForgotMode(false);
    setError(null);
    setNotice(null);
  }, [activeTab]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      if (!isForgotMode) {
        const { data, error: signInErr } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInErr) setError(signInErr.message);
        else if (data?.user) void syncUserProfileFromAuthUser(data.user);
      } else {
        const { error: resetErr } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: window.location.origin,
        });
        if (resetErr) setError(resetErr.message);
        else setNotice('Si existe una cuenta asociada a ese correo, recibirás un enlace para restablecer tu contraseña.');
      }
    } catch {
      setError('Ocurrió un error inesperado al procesar la solicitud.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div id="acceso" className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-sm space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div role="tablist" aria-label="Acceso o registro" className="grid grid-cols-2 flex-1 bg-slate-100 border border-slate-200 p-1 rounded-lg">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'login'}
            onClick={() => onChangeTab('login')}
            className={`h-8 rounded-md text-[12.5px] font-semibold transition-colors cursor-pointer ${
              activeTab === 'login' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Iniciar Sesión
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'register'}
            onClick={() => onChangeTab('register')}
            className={`h-8 rounded-md text-[12.5px] font-semibold transition-colors cursor-pointer ${
              activeTab === 'register' ? 'bg-white text-[#059669] shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Crear Cuenta
          </button>
        </div>
      </div>

      {activeTab === 'register' ? (
        <PublicRegisterForm
          onOpenLegal={onOpenLegal}
          onSwitchToLogin={() => onChangeTab('login')}
          initialCoachRole={initialRegisterRole}
        />
      ) : (
        <form onSubmit={handleLoginSubmit} className="space-y-3.5">
          <div>
            <p className="text-[12.5px] text-slate-600">
              {isForgotMode
                ? 'Introduce tu correo para recibir el enlace de recuperación.'
                : 'Accede a tu pizarra, sesiones semanales, partido en directo y estadísticas.'}
            </p>
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-slate-700 mb-1">Correo electrónico</label>
            <input
              ref={emailInputRef}
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              placeholder="entrenador@club.com"
              className="block w-full h-9 px-3 border border-slate-300 rounded-md bg-white text-[13px] text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#059669]"
            />
          </div>

          {!isForgotMode && (
            <div>
              <label className="block text-[12px] font-semibold text-slate-700 mb-1">Contraseña</label>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                placeholder="••••••••"
                className="block w-full h-9 px-3 border border-slate-300 rounded-md bg-white text-[13px] text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#059669]"
              />
            </div>
          )}

          {error && <div className="p-2.5 bg-red-50 border border-red-200 rounded-md text-[12px] text-red-700">{error}</div>}
          {notice && <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-md text-[12px] text-emerald-800">{notice}</div>}

          <button
            type="submit"
            disabled={loading}
            className="w-full h-9 flex justify-center items-center px-4 rounded-md text-[13px] font-semibold text-white bg-[#059669] hover:bg-[#047857] disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : isForgotMode ? (
              'Enviar Enlace de Recuperación'
            ) : (
              'Entrar a AM Manager'
            )}
          </button>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11.5px]">
            {isForgotMode ? (
              <button type="button" onClick={() => { setIsForgotMode(false); setError(null); setNotice(null); }} className="text-slate-600 hover:text-slate-900 cursor-pointer">
                ← Volver a Iniciar Sesión
              </button>
            ) : (
              <button type="button" onClick={() => { setIsForgotMode(true); setError(null); setNotice(null); }} className="text-slate-500 hover:text-[#059669] cursor-pointer">
                ¿Olvidaste tu contraseña?
              </button>
            )}
            <span className="inline-flex items-center gap-1 text-slate-400">
              <Lock className="w-3 h-3 text-[#059669]" /> Datos privados RGPD
            </span>
          </div>
        </form>
      )}
    </div>
  );
};
