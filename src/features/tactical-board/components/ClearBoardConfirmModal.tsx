import React from 'react';
import { AlertTriangle } from 'lucide-react';

interface ClearBoardConfirmModalProps {
  isOpen: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export const ClearBoardConfirmModal: React.FC<ClearBoardConfirmModalProps> = ({
  isOpen,
  onCancel,
  onConfirm,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[80] bg-slate-900/45 backdrop-blur-xs flex justify-center items-center p-4">
      <div className="max-h-[90vh] overflow-y-auto custom-scrollbar bg-white border border-slate-200 rounded-lg p-6 w-full max-w-sm shadow-lg text-slate-900">
        <div className="flex items-center gap-4 mb-4">
          <div className="w-12 h-12 rounded-full bg-red-50 border border-red-200 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-6 h-6 text-red-600" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">¿Limpiar Pizarra?</h3>
        </div>
        <p className="text-slate-600 text-sm mb-6 pl-16">
          ¿Estás seguro de que quieres vaciar la pizarra por completo? Se perderán todas las fichas, zonas y el timeline.
        </p>
        <div className="flex gap-3 pl-16">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 py-2.5 rounded-md bg-white border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50 transition-colors cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="flex-1 py-2.5 rounded-md bg-red-600 text-white font-semibold hover:bg-red-700 transition-colors cursor-pointer"
          >
            Limpiar
          </button>
        </div>
      </div>
    </div>
  );
};
