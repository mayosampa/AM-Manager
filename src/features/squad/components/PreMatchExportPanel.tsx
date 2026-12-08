import React from 'react';
import { Edit3, FileText, MessageCircle, Printer, Save } from 'lucide-react';

interface PreMatchExportPanelProps {
  waTemplate: string;
  finalWaText: string;
  isEditingWa: boolean;
  isGeneratingPdf: boolean;
  onChangeTemplate: (val: string) => void;
  onStartEditWa: () => void;
  onSaveTemplate: () => void;
  onWhatsApp: () => void;
  onPdf: () => void;
}

export const PreMatchExportPanel: React.FC<PreMatchExportPanelProps> = ({
  waTemplate,
  finalWaText,
  isEditingWa,
  isGeneratingPdf,
  onChangeTemplate,
  onStartEditWa,
  onSaveTemplate,
  onWhatsApp,
  onPdf,
}) => {
  return (
    <div className="lg:col-span-5 flex flex-col gap-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
        <div className="flex justify-between items-center pb-3 mb-3 border-b border-slate-200">
          <h2 className="text-[13px] font-bold text-slate-900 flex items-center gap-2">
            <MessageCircle className="w-4 h-4 text-[#059669]" />
            Plantilla para WhatsApp
          </h2>
          {isEditingWa ? (
            <button type="button" onClick={onSaveTemplate} className="text-[#059669] hover:underline text-[12px] font-semibold flex items-center gap-1 cursor-pointer">
              <Save className="w-3.5 h-3.5" /> Guardar
            </button>
          ) : (
            <button type="button" onClick={onStartEditWa} className="text-slate-500 hover:text-slate-900 text-[12px] flex items-center gap-1 cursor-pointer">
              <Edit3 className="w-3.5 h-3.5" /> Editar formato
            </button>
          )}
        </div>

        {isEditingWa ? (
          <div className="flex flex-col gap-2">
            <textarea
              value={waTemplate}
              onChange={e => onChangeTemplate(e.target.value)}
              className="w-full h-44 bg-slate-50 text-slate-900 p-3 rounded-md border border-slate-300 focus:outline-none focus:border-[#059669] text-[12px] resize-none font-mono"
            />
            <p className="font-mono text-[10px] text-slate-500">
              Variables: {'{{rival}}'}, {'{{fecha}}'}, {'{{hora}}'}, {'{{campo}}'}, {'{{convocados}}'}
            </p>
          </div>
        ) : (
          <div className="w-full h-44 bg-slate-50 text-slate-700 p-3 rounded-md border border-slate-200 overflow-y-auto whitespace-pre-wrap text-[12px] font-mono custom-scrollbar">
            {finalWaText}
          </div>
        )}

        <button
          type="button"
          onClick={onWhatsApp}
          className="w-full h-9 mt-3 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-900 font-semibold text-[12px] rounded-md transition-colors flex items-center justify-center gap-2 cursor-pointer"
        >
          <MessageCircle className="w-3.5 h-3.5 text-[#059669]" />
          Compartir por WhatsApp
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
        <h2 className="text-[13px] font-bold text-slate-900 mb-1 flex items-center gap-2">
          <FileText className="w-4 h-4 text-slate-500" />
          Documento Oficial (PDF)
        </h2>
        <p className="text-slate-600 text-[12px] mb-4">
          Genera una hoja oficial con escudo y dorsales lista para imprimir o enviar al grupo.
        </p>
        <button
          type="button"
          onClick={onPdf}
          disabled={isGeneratingPdf}
          className="w-full h-9 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-[12px] rounded-md transition-colors flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
        >
          <Printer className="w-3.5 h-3.5" />
          {isGeneratingPdf ? 'Generando PDF...' : 'Descargar Convocatoria PDF'}
        </button>
      </div>
    </div>
  );
};
