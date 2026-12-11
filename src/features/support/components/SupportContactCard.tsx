import React, { useState } from 'react';
import { Check, ChevronDown, Copy, LifeBuoy, Mail, Send } from 'lucide-react';
import { CONTACTO_EMAIL, type LegalDocType } from '../../legal/data/legalDocuments';

interface SupportContactCardProps {
  variant?: 'landing' | 'settings';
  onOpenLegal?: (tab: LegalDocType) => void;
  userEmail?: string;
}

const SUPPORT_TOPICS = ['Incidencia técnica', 'Duda de uso', 'Clubes y Coordinación', 'Privacidad / RGPD'] as const;

export const SupportContactCard: React.FC<SupportContactCardProps> = ({
  variant = 'settings',
  onOpenLegal,
  userEmail,
}) => {
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [showQuickForm, setShowQuickForm] = useState(false);
  const [topic, setTopic] = useState<(typeof SUPPORT_TOPICS)[number]>('Duda de uso');
  const [message, setMessage] = useState('');

  const copyText = async (text: string, mode: 'email' | 'summary') => {
    try {
      await navigator.clipboard.writeText(text);
      if (mode === 'email') {
        setCopiedEmail(true);
        setTimeout(() => setCopiedEmail(false), 2000);
      } else {
        setCopiedSummary(true);
        setTimeout(() => setCopiedSummary(false), 2000);
      }
    } catch {
      /* ignore clipboard refusal */
    }
  };

  const currentUrl = typeof window !== 'undefined' ? window.location.origin : 'https://ammanager.es';
  const bodyLines = [
    `Motivo: ${topic}`,
    userEmail ? `Cuenta: ${userEmail}` : null,
    `Origen: ${currentUrl}`,
    '',
    message.trim() || 'Describe brevemente tu duda o incidencia aquí.',
  ]
    .filter((v): v is string => v !== null)
    .join('\n');

  const mailtoHref = `mailto:${CONTACTO_EMAIL}?subject=${encodeURIComponent(`[AM Manager] ${topic}`)}&body=${encodeURIComponent(bodyLines)}`;

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
      <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0">
            <LifeBuoy className="w-4 h-4 text-[#059669]" />
          </div>
          <div>
            <h2 className="text-[14px] font-bold text-slate-900">Atención al Cliente y Soporte</h2>
            <p className="text-[11.5px] text-slate-600">
              Soporte técnico, dudas de uso, clubes y consultas de privacidad (RGPD).
            </p>
          </div>
        </div>
        {variant === 'landing' && (
          <span className="font-mono text-[11px] font-semibold text-[#059669] bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full">
            Canal directo
          </span>
        )}
      </div>

      <div className="p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-lg bg-[#F8FAFC] border border-slate-200">
          <div className="min-w-0">
            <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
              Correo oficial de soporte y notificaciones
            </div>
            <div className="font-mono text-[13.5px] font-bold text-slate-900 truncate mt-0.5">{CONTACTO_EMAIL}</div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void copyText(CONTACTO_EMAIL, 'email')}
              className="h-8 px-3 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              {copiedEmail ? <Check className="w-3.5 h-3.5 text-[#059669]" /> : <Copy className="w-3.5 h-3.5 text-slate-500" />}
              <span>{copiedEmail ? 'Copiado' : 'Copiar correo'}</span>
            </button>
            <a
              href={`mailto:${CONTACTO_EMAIL}?subject=${encodeURIComponent('[AM Manager] Consulta de soporte')}`}
              className="h-8 px-3 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-[12px] font-semibold inline-flex items-center gap-1.5"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Escribir por correo</span>
            </a>
          </div>
        </div>

        <div className="space-y-3">
          <button
            type="button"
            onClick={() => setShowQuickForm(v => !v)}
            className="text-[12px] font-semibold text-slate-700 hover:text-[#059669] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showQuickForm ? 'rotate-180' : ''}`} />
            <span>Preparar reporte de incidencia o consulta rápida</span>
          </button>

          {showQuickForm && (
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Motivo</label>
                  <select
                    value={topic}
                    onChange={e => setTopic(e.target.value as (typeof SUPPORT_TOPICS)[number])}
                    className="w-full h-9 px-2.5 bg-white border border-slate-300 rounded-md text-[12px] text-slate-900 focus:outline-none focus:border-[#059669]"
                  >
                    {SUPPORT_TOPICS.map(t => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Detalle breve</label>
                  <input
                    type="text"
                    value={message}
                    onChange={e => setMessage(e.target.value)}
                    placeholder="Ej: pantalla donde ocurre, navegador o duda concreta..."
                    className="w-full h-9 px-3 bg-white border border-slate-300 rounded-md text-[12px] text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#059669]"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={mailtoHref}
                  className="h-8 px-3 rounded-md bg-[#059669] hover:bg-[#047857] text-white text-[12px] font-semibold inline-flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Abrir en mi cliente de correo</span>
                </a>
                <button
                  type="button"
                  onClick={() => void copyText(`Para: ${CONTACTO_EMAIL}\nAsunto: [AM Manager] ${topic}\n\n${bodyLines}`, 'summary')}
                  className="h-8 px-3 rounded-md bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedSummary ? <Check className="w-3.5 h-3.5 text-[#059669]" /> : <Copy className="w-3.5 h-3.5 text-slate-500" />}
                  <span>{copiedSummary ? 'Resumen copiado' : 'Copiar resumen'}</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {onOpenLegal && (
          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11.5px] text-slate-500">
            <span className="font-semibold text-slate-700">Documentación legal:</span>
            <button type="button" onClick={() => onOpenLegal('terms')} className="hover:text-[#059669] cursor-pointer">
              Aviso Legal y Condiciones
            </button>
            <button type="button" onClick={() => onOpenLegal('privacy')} className="hover:text-[#059669] cursor-pointer">
              Política de Privacidad
            </button>
            <button type="button" onClick={() => onOpenLegal('dpa')} className="hover:text-[#059669] cursor-pointer">
              Contrato DPA (Art. 28)
            </button>
            <button type="button" onClick={() => onOpenLegal('cookies')} className="hover:text-[#059669] cursor-pointer">
              Política de Cookies
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
