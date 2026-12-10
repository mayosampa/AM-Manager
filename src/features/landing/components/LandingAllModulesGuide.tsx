import React from 'react';
import {
  Activity,
  ArrowUp,
  BookOpen,
  Building2,
  CalendarDays,
  ClipboardCheck,
  LayoutDashboard,
  PlayCircle,
  Presentation,
  ShieldAlert,
  Trophy,
} from 'lucide-react';

interface LandingAllModulesGuideProps {
  onFocusAccess: () => void;
}

const ALL_MODULES: Array<{
  title: string;
  desc: string;
  icon: React.FC<{ className?: string }>;
}> = [
  {
    title: 'Resumen',
    desc: 'Panel diario con próximo partido, sesiones de la semana, bajas y estado general del equipo.',
    icon: LayoutDashboard,
  },
  {
    title: 'Pizarra Táctica',
    desc: 'Diseño de ejercicios y ABP en campo completo o medio campo, animación por fotogramas y exportación a vídeo .mp4 y PDF.',
    icon: Presentation,
  },
  {
    title: 'Biblioteca de Ejercicios',
    desc: 'Repositorio personal y compartido de Mi Club filtrable por categoría, duración, modalidad y jugadores.',
    icon: BookOpen,
  },
  {
    title: 'Planificador y Preparación de Sesiones',
    desc: 'Calendario de microciclos, clonado y replanificación rápida de entrenamientos y hojas de sesión en PDF.',
    icon: CalendarDays,
  },
  {
    title: 'Día de Partido (Previa y Directo)',
    desc: 'Convocatorias WhatsApp y PDF, pizarra rápida de charla, cronómetro en vivo y acta minuto a minuto.',
    icon: PlayCircle,
  },
  {
    title: "Rendimiento e Impacto (/ 90')",
    desc: "22 estadísticas configurables, ratios cada 90', diferencial On/Off, cuadrante Ataque-Defensa y química de parejas.",
    icon: Activity,
  },
  {
    title: 'Plantilla y Control de 5ª Amarilla',
    desc: 'Fichas de jugadores, disponibilidad, alertas internas de apercibidos y sancionados (RGPD) e importación CSV/Excel.',
    icon: ShieldAlert,
  },
  {
    title: 'Régimen Interno y Asistencia',
    desc: 'Pase de lista en entrenamientos, informes PDF de asistencia semanal o mensual y control disciplinario interno.',
    icon: ClipboardCheck,
  },
  {
    title: 'Clasificación 1-Clic y Rivales / Scouting',
    desc: 'Sincronización de tabla oficial, proyección de liga y calendario, más informes tácticos del próximo rival.',
    icon: Trophy,
  },
  {
    title: 'Espacio de Coordinación (Panel de Club)',
    desc: 'Vista ejecutiva en solo lectura para directores deportivos con todos los equipos, agenda del fin de semana y cuerpo técnico.',
    icon: Building2,
  },
];

export const LandingAllModulesGuide: React.FC<LandingAllModulesGuideProps> = ({ onFocusAccess }) => {
  return (
    <section id="todos-los-apartados" className="bg-[#F8FAFC] border-b border-slate-200 py-14 sm:py-18">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#059669]">
              Guía Completa de la Plataforma
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Todos los apartados de AM Manager
            </h2>
            <p className="text-[14px] text-slate-600">
              Cada herramienta que encontrarás dentro de la aplicación según tu rol de Entrenador o Coordinación.
            </p>
          </div>
          <span className="font-mono text-[12px] font-semibold text-slate-500 tabular-nums">
            10 módulos integrados
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {ALL_MODULES.map((mod, idx) => {
            const IconComp = mod.icon;
            return (
              <div
                key={mod.title}
                className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex items-start gap-3.5"
              >
                <div className="w-9 h-9 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-[#059669] shrink-0 mt-0.5">
                  <IconComp className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10.5px] font-bold text-slate-400 tabular-nums">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <h3 className="text-[14px] font-bold text-slate-900">{mod.title}</h3>
                  </div>
                  <p className="text-[12.5px] text-slate-600 mt-1 leading-relaxed">{mod.desc}</p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="pt-2 flex justify-center">
          <button
            type="button"
            onClick={onFocusAccess}
            className="h-10 px-6 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-[13.5px] font-semibold inline-flex items-center gap-2 cursor-pointer shadow-xs transition-colors"
          >
            <span>Entrar o crear cuenta gratis</span>
            <ArrowUp className="w-4 h-4" />
          </button>
        </div>
      </div>
    </section>
  );
};
