import React from 'react';
import { ArrowUpRight, Trophy } from 'lucide-react';
import {
  IconPlanner,
  IconSquadJersey,
  IconMatchDay,
  IconTacticalBoard,
  IconExerciseLibrary,
  IconRivalsScouting,
} from '../../../shared/ui/SectionIcons';

export type HomeNavTarget =
  | 'home'
  | 'tactics'
  | 'roster'
  | 'match'
  | 'standings'
  | 'calendar'
  | 'session-prep'
  | 'stats'
  | 'history'
  | 'library'
  | 'rivals'
  | 'fines'
  | 'settings';

interface HomeKpiAndModulesProps {
  totalRoster: number;
  availableCount: number;
  injuredCount: number;
  suspendedCount: number;
  unavailableCount: number;
  savedExercisesCount: number;
  onNavigate: (view: HomeNavTarget) => void;
}

export const HomeKpiAndModules: React.FC<HomeKpiAndModulesProps> = ({
  totalRoster,
  availableCount,
  injuredCount,
  suspendedCount,
  unavailableCount,
  savedExercisesCount,
  onNavigate,
}) => {
  const modules = [
    { id: 'tactics' as const, title: 'Pizarra Táctica', desc: 'Lienzo interactivo para jugadas, animaciones y exportación PDF con notas.', icon: IconTacticalBoard, meta: 'Modo estudio' },
    { id: 'calendar' as const, title: 'Planificador', desc: 'Estructura microciclos semanales, hojas de sesión y control de asistencia.', icon: IconPlanner, meta: 'Microciclo' },
    { id: 'match' as const, title: 'Día de Partido', desc: 'Convocatorias, alineación titular y cronómetro de acciones en directo.', icon: IconMatchDay, meta: 'Convocatoria y acta' },
    { id: 'standings' as const, title: 'Clasificación y Liga', desc: 'Tabla oficial de tu grupo, balance y calendario completo de liga.', icon: Trophy, meta: 'Competición' },
    { id: 'roster' as const, title: 'Plantilla', desc: 'Fichas técnicas, disponibilidad, sanciones y dorsales.', icon: IconSquadJersey, meta: `${totalRoster} activos` },
    { id: 'library' as const, title: 'Biblioteca de Tareas', desc: 'Catálogo de ejercicios clasificados por objetivos tácticos y duración.', icon: IconExerciseLibrary, meta: `${savedExercisesCount} tareas` },
    { id: 'rivals' as const, title: 'Rivales & Scouting', desc: 'Informes tácticos de equipos de la liga, jugadores clave y debilidades.', icon: IconRivalsScouting, meta: 'Análisis' },
  ];

  return (
    <>
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-px bg-[#1F1F1F] border border-[#1F1F1F] rounded-lg overflow-hidden">
        <div className="bg-[#0A0A0A] p-4 flex flex-col justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#777777]">Plantilla Total</span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-mono font-semibold text-[#EDEDED] tabular-nums">{totalRoster}</span>
            <span className="text-[11px] text-[#555555]">fichas</span>
          </div>
        </div>
        <div className="bg-[#0A0A0A] p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#777777]">Disponibles</span>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-mono font-semibold text-[#EDEDED] tabular-nums">{availableCount}</span>
            <span className="text-[11px] font-mono tabular-nums text-emerald-600 font-semibold">
              {totalRoster > 0 ? `${Math.round((availableCount / totalRoster) * 100)}%` : '0%'}
            </span>
          </div>
        </div>
        <div className="bg-[#0A0A0A] p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#777777]">Lesionados</span>
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-mono font-semibold text-[#EDEDED] tabular-nums">{injuredCount}</span>
            <span className="text-[11px] text-[#666666]">bajas</span>
          </div>
        </div>
        <div className="bg-[#0A0A0A] p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#777777]">Sancionados</span>
            <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-mono font-semibold text-[#EDEDED] tabular-nums">{suspendedCount}</span>
            <span className="text-[11px] text-[#666666]">no conv.</span>
          </div>
        </div>
        <div className="bg-[#0A0A0A] p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#777777]">Ausentes</span>
            <span className="w-1.5 h-1.5 rounded-full bg-zinc-500" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-mono font-semibold text-[#EDEDED] tabular-nums">{unavailableCount}</span>
            <span className="text-[11px] text-[#666666]">permiso</span>
          </div>
        </div>
        <div className="bg-[#0A0A0A] p-4 flex flex-col justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#777777]">Biblioteca</span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-mono font-semibold text-[#EDEDED] tabular-nums">{savedExercisesCount}</span>
            <span className="text-[11px] text-[#555555]">tareas</span>
          </div>
        </div>
      </section>

      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-[12px] font-semibold uppercase tracking-wider text-[#777777]">Módulos Principales</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {modules.map(mod => (
            <button
              key={mod.id}
              onClick={() => onNavigate(mod.id)}
              className="group bg-[#0A0A0A] hover:bg-[#0F0F0F] border border-[#1F1F1F] hover:border-[#363636] rounded-lg p-5 text-left transition-colors flex flex-col justify-between cursor-pointer"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-8 h-8 rounded-md bg-[#121212] border border-[#242424] group-hover:border-[#383838] flex items-center justify-center text-[#EDEDED] transition-colors">
                    <mod.icon className="w-4 h-4" />
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-[#666666]">{mod.meta}</span>
                    <ArrowUpRight className="w-4 h-4 text-[#444444] group-hover:text-[#EDEDED] transition-colors" />
                  </div>
                </div>
                <h3 className="text-[14px] font-semibold text-[#EDEDED] mb-1">{mod.title}</h3>
                <p className="text-[13px] text-[#888888] leading-relaxed">{mod.desc}</p>
              </div>
            </button>
          ))}
        </div>
      </section>
    </>
  );
};
