import React, { useState } from 'react';
import { Download, FileSpreadsheet, ShieldCheck, Upload, X } from 'lucide-react';
import { Player } from '../../../types';
import { LINE_GROUPS, POSITION_CATALOG } from '../domain/positions';
import {
  ImportedRosterRow,
  buildPlayersFromImportedRows,
  downloadRosterTemplateExcel,
  parseRosterFile,
} from '../services/rosterImportService';

interface RosterImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  existingPlayers: Player[];
  onImportPlayers: (newPlayers: Player[]) => Promise<void> | void;
}

export const RosterImportModal: React.FC<RosterImportModalProps> = ({
  isOpen,
  onClose,
  existingPlayers,
  onImportPlayers,
}) => {
  const [rows, setRows] = useState<ImportedRosterRow[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  if (!isOpen) return null;

  const selectedCount = rows.filter(r => r.selected && r.name.trim()).length;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setIsParsing(true);
    setErrorMsg(null);
    try {
      const parsed = await parseRosterFile(file, existingPlayers);
      setRows(parsed);
    } catch (err: any) {
      setErrorMsg(err?.message || 'No se pudo leer el archivo seleccionado.');
      setRows([]);
    } finally {
      setIsParsing(false);
    }
  };

  const updateRow = (tempId: string, patch: Partial<ImportedRosterRow>) => {
    setRows(prev => prev.map(r => (r.tempId === tempId ? { ...r, ...patch } : r)));
  };

  const handleConfirm = async () => {
    const playersToAdd = buildPlayersFromImportedRows(rows);
    if (playersToAdd.length === 0) return;
    setIsSaving(true);
    try {
      await onImportPlayers(playersToAdd);
      setRows([]);
      setErrorMsg(null);
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Error al guardar los jugadores importados.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="roster-import-title"
      className="fixed inset-0 z-[150] bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="bg-white border border-slate-200 rounded-lg w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden shadow-lg">
        <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <FileSpreadsheet className="w-4.5 h-4.5 text-[#059669]" />
            <div>
              <h2 id="roster-import-title" className="text-[14px] font-semibold text-slate-900">
                Importar Plantilla Propia (CSV / Excel)
              </h2>
              <p className="text-[11px] text-slate-500">
                Columnas compatibles: Dorsal, Nombre o Apodo, Posición y Pierna.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-slate-400 hover:text-slate-900 hover:bg-slate-200/70 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex-1 space-y-4 custom-scrollbar">
          <div className="p-3 rounded-md bg-emerald-50 border border-emerald-200 text-[12px] text-emerald-900 flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-[#059669] shrink-0 mt-0.5" />
            <span>
              Sube únicamente la hoja de cálculo propia de tu club. Para categorías de fútbol base (menores) se recomienda emplear solo nombre de pila, apodo o inicial.
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <label className="h-9 px-3.5 rounded-md bg-[#059669] hover:bg-[#047857] text-white text-[12px] font-semibold flex items-center gap-1.5 cursor-pointer transition-colors">
              <Upload className="w-3.5 h-3.5" />
              <span>{isParsing ? 'Leyendo archivo...' : 'Seleccionar archivo (.csv / .xlsx)'}</span>
              <input
                type="file"
                accept=".csv,.xlsx,.xls,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
            <button
              type="button"
              onClick={() => downloadRosterTemplateExcel()}
              className="h-9 px-3.5 rounded-md bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-[12px] font-medium flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-slate-500" />
              <span>Descargar plantilla Excel</span>
            </button>
          </div>

          {errorMsg && (
            <div role="alert" className="p-3 rounded-md bg-red-50 border border-red-200 text-[12px] text-red-700">
              {errorMsg}
            </div>
          )}

          {rows.length > 0 && (
            <div className="border border-slate-200 rounded-md overflow-hidden">
              <div className="px-3.5 py-2 bg-slate-50 border-b border-slate-200 text-[11px] font-medium text-slate-600 flex items-center justify-between">
                <span>Vista previa editable ({rows.length} detectados)</span>
                <span>{selectedCount} seleccionados</span>
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                {rows.map(row => (
                  <div key={row.tempId} className="px-3 py-2 flex flex-wrap sm:flex-nowrap items-center gap-2 text-[12px]">
                    <input
                      type="checkbox"
                      checked={row.selected}
                      onChange={e => updateRow(row.tempId, { selected: e.target.checked })}
                      className="w-4 h-4 accent-[#059669] cursor-pointer shrink-0"
                    />
                    <input
                      type="number"
                      min={0}
                      max={99}
                      value={row.number}
                      onChange={e => updateRow(row.tempId, { number: Number(e.target.value) || 0 })}
                      className="w-14 h-8 bg-white border border-slate-300 rounded px-2 font-mono text-slate-900"
                    />
                    <input
                      type="text"
                      value={row.name}
                      onChange={e => updateRow(row.tempId, { name: e.target.value })}
                      className="flex-1 min-w-[140px] h-8 bg-white border border-slate-300 rounded px-2.5 text-slate-900"
                    />
                    <select
                      value={row.position}
                      onChange={e => updateRow(row.tempId, { position: e.target.value })}
                      className="w-36 h-8 bg-white border border-slate-300 rounded px-2 text-slate-900"
                    >
                      {LINE_GROUPS.map(line => (
                        <optgroup key={line} label={line}>
                          {POSITION_CATALOG[line].map(opt => (
                            <option key={opt.code} value={opt.code}>
                              {opt.code} · {opt.label}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                    {row.isDuplicate && (
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-700 shrink-0">
                        Ya existe
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-8 px-3.5 rounded-md bg-white border border-slate-200 text-slate-700 text-[12px] font-medium hover:bg-slate-100 cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={selectedCount === 0 || isSaving}
            onClick={handleConfirm}
            className="h-8 px-4 rounded-md bg-[#059669] hover:bg-[#047857] text-white text-[12px] font-semibold cursor-pointer disabled:opacity-50"
          >
            {isSaving ? 'Importando...' : `Importar ${selectedCount} jugador${selectedCount === 1 ? '' : 'es'}`}
          </button>
        </div>
      </div>
    </div>
  );
};
