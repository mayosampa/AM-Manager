import React from 'react';
import { ShieldAlert } from 'lucide-react';

interface MatchActiveSessionPromptProps {
  onResume: () => void;
  onDiscard: () => void;
}

export const MatchActiveSessionPrompt: React.FC<MatchActiveSessionPromptProps> = ({
  onResume,
  onDiscard,
}) => {
  return (
    <div className="flex flex-col max-w-md mx-auto w-full justify-center items-center h-[70vh]">
      <div className="bg-white border border-slate-200 rounded-xl p-6 w-full text-center shadow-sm">
        <div className="w-10 h-10 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center mx-auto mb-4">
          <ShieldAlert className="w-5 h-5 text-amber-600" />
        </div>
        <h2 className="text-[18px] font-bold text-slate-900 mb-1 tracking-tight">
          Sesión de Partido en Curso
        </h2>
        <p className="text-slate-600 mb-6 text-[13px]">
          Se ha detectado un partido en directo pausado o pendiente de finalizar.
        </p>
        <div className="space-y-2">
          <button
            type="button"
            onClick={onResume}
            className="w-full h-9 bg-[#059669] hover:bg-[#047857] text-white font-semibold text-[13px] rounded-md transition-colors cursor-pointer"
          >
            Reanudar Partido en Directo
          </button>
          <button
            type="button"
            onClick={onDiscard}
            className="w-full h-9 text-rose-600 font-semibold text-[12px] rounded-md border border-slate-200 hover:bg-rose-50 transition-colors cursor-pointer"
          >
            Descartar Sesión
          </button>
        </div>
      </div>
    </div>
  );
};
