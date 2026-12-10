import React from 'react';
import { ArrowRight, Building2, CalendarDays, Check, Eye, Users } from 'lucide-react';

interface LandingClubCoordinationSectionProps {
  onSelectClubRegister: () => void;
}

const COORDINATION_HIGHLIGHTS = [
  'Supervisión multi-equipo en solo lectura: asistencia 30d, sesiones semanales y alertas de plantilla corta.',
  'Agenda del Fin de Semana unificada con todos los partidos del club y estado de convocatoria.',
  'Biblioteca Metodológica Común (Mi Club) para compartir tareas desde la pizarra con todo el cuerpo técnico.',
  'Vinculación inmediata de entrenadores mediante código de invitación y gestión centralizada de roles.',
];

const MOCK_CLUB_TEAMS = [
  { name: 'Juvenil A', mod: 'F11', attendance: '91%', available: '19 disp.', match: 'Sáb 17:30 · Local', status: 'Convocatoria cerrada' },
  { name: 'Cadete A', mod: 'F11', attendance: '87%', available: '17 disp. · 2 aperc.', match: 'Dom 11:00 · Visitante', status: 'Convocatoria cerrada' },
  { name: 'Alevín A', mod: 'F7', attendance: '94%', available: '12 disp.', match: 'Sáb 10:15 · Local', status: 'Pendiente cierre' },
];

export const LandingClubCoordinationSection: React.FC<LandingClubCoordinationSectionProps> = ({
  onSelectClubRegister,
}) => {
  return (
    <section id="coordinacion-club" className="bg-[#F8FAFC] border-b border-slate-200 py-14 sm:py-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        <div className="lg:col-span-5 space-y-4">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded bg-emerald-50 border border-emerald-200 text-[#059669] text-[11px] font-bold uppercase tracking-wider">
            <Building2 className="w-3.5 h-3.5" />
            <span>Coordinación de Equipos y Clubes</span>
          </div>

          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight leading-snug">
            Panel de Club para directores deportivos y coordinadores
          </h2>

          <p className="text-[14px] text-slate-600 leading-relaxed">
            AM Manager separa el espacio operativo de <strong>Entrenador</strong> del espacio de{' '}
            <strong>Coordinación</strong>. Si además diriges tu propio equipo, alternas entre ambos modos en 1 clic sin mezclar datos.
          </p>

          <ul className="space-y-2.5 pt-1">
            {COORDINATION_HIGHLIGHTS.map(item => (
              <li key={item} className="flex items-start gap-2.5 text-[13px] text-slate-700 leading-snug">
                <Check className="w-4 h-4 text-[#059669] shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div className="pt-2">
            <button
              type="button"
              onClick={onSelectClubRegister}
              className="h-10 px-5 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-[13px] font-semibold inline-flex items-center gap-2 cursor-pointer shadow-xs transition-colors"
            >
              <span>Crear cuenta de Coordinación / Club</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-[#059669]">
                  <Building2 className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-[13.5px] font-bold text-slate-900">Panel de Club · C.D. Miramar</div>
                  <div className="text-[11px] text-slate-500">Dirección Deportiva y Metodología</div>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200 text-[10.5px] font-semibold text-slate-700">
                <Eye className="w-3 h-3 text-[#059669]" /> Modo solo lectura
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-center sm:text-left">
              {[
                { label: 'Equipos vinculados', value: '6', tone: 'text-slate-900' },
                { label: 'Asistencia 30d', value: '88%', tone: 'text-[#059669]' },
                { label: 'Tareas Mi Club', value: '14', tone: 'text-slate-900' },
              ].map(kpi => (
                <div key={kpi.label} className="bg-[#F8FAFC] border border-slate-200 rounded-lg p-3">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">{kpi.label}</div>
                  <div className={`font-mono text-lg sm:text-xl font-extrabold tabular-nums mt-0.5 ${kpi.tone}`}>{kpi.value}</div>
                </div>
              ))}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-[#059669]" /> Pulso de Equipos y Fin de Semana
                </span>
                <span className="inline-flex items-center gap-1 text-slate-400">
                  <CalendarDays className="w-3.5 h-3.5" /> Agenda del Club
                </span>
              </div>

              {MOCK_CLUB_TEAMS.map(team => (
                <div
                  key={team.name}
                  className="bg-[#F8FAFC] border border-slate-200 rounded-lg px-3 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[12px]"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-bold text-slate-900 truncate">{team.name}</span>
                    <span className="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-600">
                      {team.mod}
                    </span>
                    <span className="font-mono text-[11px] font-semibold text-[#059669] tabular-nums">
                      Asist. {team.attendance}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="text-slate-600 font-medium tabular-nums">{team.available}</span>
                    <span className="text-slate-300">·</span>
                    <span className="text-slate-700 font-medium">{team.match}</span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                        team.status === 'Convocatoria cerrada'
                          ? 'bg-emerald-50 border border-emerald-200 text-[#059669]'
                          : 'bg-amber-50 border border-amber-200 text-amber-800'
                      }`}
                    >
                      {team.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
