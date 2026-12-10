import React, { useState } from 'react';
import { BarChart3, BookOpen, Check, PlayCircle, Presentation } from 'lucide-react';
import {
  BoardPreviewMockup,
  LiveMatchPreviewMockup,
  SessionsPreviewMockup,
  StatsPreviewMockup,
  type WorkflowPillarId,
} from './LandingWorkflowMockups';

const WORKFLOW_PILLARS: Array<{
  id: WorkflowPillarId;
  step: string;
  tabLabel: string;
  title: string;
  description: string;
  bullets: string[];
  icon: React.FC<{ className?: string }>;
}> = [
  {
    id: 'board',
    step: '01',
    tabLabel: 'Pizarra Táctica',
    title: 'Diseña tareas y jugadas en Campo Completo o Medio Campo',
    description:
      'Crea tus ejercicios y acciones a balón parado con conos, picas, porterías, dibujo libre con lápiz táctil y animación por fotogramas lista para enviar al vestuario.',
    bullets: [
      'Conmutador instantáneo Campo Completo | Medio Campo ampliado',
      'Trazos a mano alzada en tablet o móvil, fotogramas animados y zonas',
      'Exportación directa a vídeo .mp4 o ficha técnica PDF con tu escudo',
    ],
    icon: Presentation,
  },
  {
    id: 'sessions',
    step: '02',
    tabLabel: 'Biblioteca y Sesiones',
    title: 'Guarda ejercicios por categorías y construye tu semana en minutos',
    description:
      'Almacena tus tareas en Biblioteca (privada o compartida en Mi Club), arrástralas al Planificador semanal, controla asistencia y genera la Hoja de Sesión PDF.',
    bullets: [
      'Reutiliza sesiones pasadas o plantillas con copia independiente por fecha',
      'Control de duración por fases, material necesario y asistencia diaria',
      'Descarga Hoja de Sesión PDF o resumen formateado para WhatsApp',
    ],
    icon: BookOpen,
  },
  {
    id: 'live',
    step: '03',
    tabLabel: 'Partido en Directo',
    title: 'Convocatoria en 1 clic y cronómetro en vivo desde el banquillo',
    description:
      'Prepara la convocatoria con alertas internas de apercibidos y apunta en directo titularidades, cambios minuto a minuto, goles y tarjetas desde el móvil o tablet.',
    bullets: [
      'Convocatoria PDF A4 oficial o texto listo para el grupo de WhatsApp',
      'Registro en vivo sin complicaciones pensado para móvil y pantalla táctil',
      'Soporte completo para Fútbol 11 y rotaciones múltiples en Fútbol 7',
    ],
    icon: PlayCircle,
  },
  {
    id: 'stats',
    step: '04',
    tabLabel: 'Estadísticas Automáticas',
    title: 'Al cerrar el partido tienes todo el rendimiento sin tocar Excel',
    description:
      'AM Manager calcula automáticamente minutos, goles, asistencias, Impacto en el Campo (/ 90\'), diferencial On/Off y química de parejas desde las actas cerradas.',
    bullets: [
      '22 métricas configurables por categorías y evolución de cada jugador',
      'Cuadrante Ataque vs. Defensa y química exacta de parejas sobre el césped',
      'Exportación profesional en Excel y dossier PDF listos para el cuerpo técnico',
    ],
    icon: BarChart3,
  },
];

export const LandingCoreWorkflowPreview: React.FC = () => {
  const [activeId, setActiveId] = useState<WorkflowPillarId>('board');
  const active = WORKFLOW_PILLARS.find(p => p.id === activeId) || WORKFLOW_PILLARS[0];

  return (
    <section id="flujo-principal" className="bg-white border-b border-slate-200 py-14 sm:py-18">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
        <div className="max-w-3xl space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#059669]">
            Flujo Principal del Entrenador
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            De la pizarra a la estadística automática en cuatro pasos conectados
          </h2>
          <p className="text-[14px] text-slate-600">
            Explora cada fase de tu semana real antes de entrar. Todas las vistas muestran ejemplos ficticios orientativos.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5" role="tablist" aria-label="Flujo principal">
          {WORKFLOW_PILLARS.map(pillar => {
            const IconComp = pillar.icon;
            const selected = pillar.id === activeId;
            return (
              <button
                key={pillar.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveId(pillar.id)}
                className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer flex items-center gap-3 ${
                  selected
                    ? 'bg-emerald-50/80 border-[#059669] shadow-xs'
                    : 'bg-[#F8FAFC] border-slate-200 hover:border-slate-300'
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border ${
                    selected ? 'bg-[#059669] text-white border-[#059669]' : 'bg-white text-slate-500 border-slate-200'
                  }`}
                >
                  <IconComp className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="font-mono text-[10px] font-bold text-slate-400">PASO {pillar.step}</div>
                  <div className={`text-[13px] font-bold truncate ${selected ? 'text-slate-900' : 'text-slate-700'}`}>
                    {pillar.tabLabel}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-5 space-y-4">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-[#059669] font-mono text-[11px] font-bold">
              {active.step} · {active.tabLabel}
            </span>
            <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 leading-snug">{active.title}</h3>
            <p className="text-[13.5px] text-slate-600 leading-relaxed">{active.description}</p>
            <ul className="space-y-2 pt-1">
              {active.bullets.map(b => (
                <li key={b} className="flex items-start gap-2 text-[13px] text-slate-700">
                  <Check className="w-4 h-4 text-[#059669] shrink-0 mt-0.5" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-7">
            {active.id === 'board' && <BoardPreviewMockup />}
            {active.id === 'sessions' && <SessionsPreviewMockup />}
            {active.id === 'live' && <LiveMatchPreviewMockup />}
            {active.id === 'stats' && <StatsPreviewMockup />}
          </div>
        </div>
      </div>
    </section>
  );
};
