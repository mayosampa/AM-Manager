import React from 'react';
import { HeartPulse, MapPin, X } from 'lucide-react';
import type { TrainingCategory } from '../../../context/SessionContext';
import {
  IconExerciseLibrary,
  IconMatchDay,
  IconTacticalBoard,
} from '../../../shared/ui/SectionIcons';

interface HomeNewSessionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStartMatch: () => void;
  onStartTraining: (cat: TrainingCategory) => void;
}

const TRAINING_CATS: Array<{ id: TrainingCategory; title: string; desc: string; icon: React.FC<{ className?: string }> }> = [
  { id: 'transition', title: 'Transiciones', desc: 'Ataque-defensa y contraataques.', icon: HeartPulse },
  { id: 'possession', title: 'Posesión', desc: 'Rondos, superioridades y juego de posición.', icon: IconTacticalBoard },
  { id: 'buildup', title: 'Salida de Balón', desc: 'Progresión desde reinicios y presión alta.', icon: MapPin },
  { id: 'set-piece', title: 'Balón Parado (ABP)', desc: 'Córners y faltas estratégicas.', icon: IconExerciseLibrary },
];

export const HomeNewSessionModal: React.FC<HomeNewSessionModalProps> = ({
  isOpen,
  onClose,
  onStartMatch,
  onStartTraining,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs z-[100] flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-xl overflow-hidden flex flex-col max-h-[90vh] shadow-xl" onClick={e => e.stopPropagation()}>
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">Iniciar Sesión en Pizarra</h3>
            <p className="text-[12px] text-slate-500">Selecciona el contexto táctico para abrir el lienzo.</p>
          </div>
          <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-900 rounded-md hover:bg-slate-200/60 transition-colors cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6">
          <div>
            <h4 className="text-[11px] font-mono uppercase tracking-wider text-slate-500 mb-2.5">Competición</h4>
            <button onClick={onStartMatch} className="w-full text-left bg-slate-50 border border-slate-200 hover:border-[#059669] rounded-lg p-4 transition-colors flex items-start gap-3.5 cursor-pointer">
              <div className="w-9 h-9 rounded-md bg-white border border-slate-200 text-[#059669] flex items-center justify-center shrink-0">
                <IconMatchDay className="w-4 h-4" />
              </div>
              <div>
                <h5 className="text-[13px] font-semibold text-slate-900 mb-0.5">Planteamiento de Partido</h5>
                <p className="text-slate-600 text-[12px]">Diseña el once inicial, presión sobre salida rival y jugadas a balón parado.</p>
              </div>
            </button>
          </div>

          <div>
            <h4 className="text-[11px] font-mono uppercase tracking-wider text-slate-500 mb-2.5">Categorías de Entrenamiento</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {TRAINING_CATS.map(cat => (
                <button key={cat.id} onClick={() => onStartTraining(cat.id)} className="text-left bg-slate-50 border border-slate-200 hover:border-[#059669] rounded-lg p-4 transition-colors cursor-pointer">
                  <div className="w-8 h-8 rounded-md bg-white border border-slate-200 text-[#059669] flex items-center justify-center mb-2.5">
                    <cat.icon className="w-4 h-4" />
                  </div>
                  <h5 className="text-[13px] font-semibold text-slate-900 mb-0.5">{cat.title}</h5>
                  <p className="text-slate-600 text-[12px]">{cat.desc}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
