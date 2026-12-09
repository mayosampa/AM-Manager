import React from 'react';
import { Check, Eye, X } from 'lucide-react';
import type { PlayerStatsAggregated } from '../../../hooks/useTeamStats';
import type { StatMetricsConfig } from '../../../types';

export interface VisibleTableColumns {
  minutes: boolean;
  cleanSheets: boolean;
  assists: boolean;
  shotsOnTarget: boolean;
  shotsOffTarget: boolean;
  fouls: boolean;
  offsides: boolean;
  cards: boolean;
}

export const DEFAULT_VISIBLE_COLUMNS: VisibleTableColumns = {
  minutes: true,
  cleanSheets: true,
  assists: true,
  shotsOnTarget: true,
  shotsOffTarget: true,
  fouls: true,
  offsides: true,
  cards: true,
};

const VISIBLE_COLUMNS_META: { key: keyof VisibleTableColumns; label: string; desc: string }[] = [
  { key: 'minutes', label: 'Minutos (Min., Min/P, % Min.)', desc: 'Tiempo de juego acumulado y promedio.' },
  { key: 'cleanSheets', label: 'Porterías a Cero (P.0)', desc: 'Partidos sin encajar gol.' },
  { key: 'assists', label: 'Asistencias (Asist.)', desc: 'Pases de gol registrados.' },
  { key: 'shotsOnTarget', label: 'Tiros a Puerta (T.P.)', desc: 'Remates entre los tres palos.' },
  { key: 'shotsOffTarget', label: 'Tiros Fuera (T.F.)', desc: 'Remates desviados.' },
  { key: 'fouls', label: 'Faltas Cometidas (Falt.)', desc: 'Infracciones registradas.' },
  { key: 'offsides', label: 'Fueras de Juego (F.J.)', desc: 'Posiciones antirreglamentarias por jugador.' },
  { key: 'cards', label: 'Tarjetas (Ama. / Roj.)', desc: 'Amonestaciones y expulsiones.' },
];

interface IndividualStatsModalsProps {
  isColumnsModalOpen: boolean;
  onCloseColumnsModal: () => void;
  statMetrics: StatMetricsConfig;
  visibleCols: VisibleTableColumns;
  onToggleCol: (key: keyof VisibleTableColumns) => void;
  selectedPlayer: PlayerStatsAggregated | null;
  selectedPlayerMeta?: { photoUrl?: string; position?: string; number?: number; name?: string };
  onClosePlayerModal: () => void;
}

export const IndividualStatsModals: React.FC<IndividualStatsModalsProps> = ({
  isColumnsModalOpen,
  onCloseColumnsModal,
  statMetrics,
  visibleCols,
  onToggleCol,
  selectedPlayer,
  selectedPlayerMeta,
  onClosePlayerModal,
}) => {
  return (
    <>
      {isColumnsModalOpen && (
        <div
          className="fixed inset-0 z-[200] bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={onCloseColumnsModal}
        >
          <div
            className="bg-white border border-slate-200 rounded-xl w-full max-w-md overflow-hidden shadow-xl"
            onClick={e => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2">
                <Eye className="w-4 h-4 text-[#059669]" />
                <h3 className="text-[14px] font-bold text-slate-900">Columnas Visibles en Tabla</h3>
              </div>
              <button onClick={onCloseColumnsModal} className="text-slate-400 hover:text-slate-900 p-1 rounded-md cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-2.5 max-h-[70vh] overflow-y-auto custom-scrollbar">
              <p className="text-[12px] text-slate-500 mb-3">
                Personaliza qué columnas deseas ver en la tabla de Rendimiento. Ocultar una columna aquí <strong>no desactiva</strong> su registro en Partido en Directo.
              </p>
              {VISIBLE_COLUMNS_META.map(col => {
                const globallyDisabled = statMetrics[col.key] === false;
                const isChecked = !globallyDisabled && visibleCols[col.key] !== false;
                return (
                  <button
                    key={col.key}
                    type="button"
                    disabled={globallyDisabled}
                    onClick={() => onToggleCol(col.key)}
                    className={`w-full text-left p-3 rounded-lg border transition-all flex items-center justify-between gap-3 ${
                      globallyDisabled
                        ? 'bg-slate-50 border-slate-200 opacity-50 cursor-not-allowed'
                        : isChecked
                        ? 'bg-emerald-50/50 border-emerald-300 text-slate-900 cursor-pointer'
                        : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300 cursor-pointer'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-[12px] font-semibold">{col.label}</div>
                      <div className="text-[11px] text-slate-500">
                        {globallyDisabled ? 'Desactivada globalmente en Configuración del Club' : col.desc}
                      </div>
                    </div>
                    <div
                      className={`w-5 h-5 rounded flex items-center justify-center border shrink-0 ${
                        isChecked ? 'bg-[#059669] border-[#059669] text-white' : 'bg-white border-slate-300 text-transparent'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    </div>
                  </button>
                );
              })}
            </div>
            <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex justify-end">
              <button
                onClick={onCloseColumnsModal}
                className="h-8 px-4 rounded-md bg-[#059669] hover:bg-[#047857] text-white text-[12px] font-semibold transition-colors cursor-pointer"
              >
                Listo
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedPlayer && (
        <div
          className="fixed inset-0 z-[200] bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={onClosePlayerModal}
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md p-5 shadow-xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <div className="flex items-center gap-3.5">
                {selectedPlayerMeta?.photoUrl ? (
                  <img src={selectedPlayerMeta.photoUrl} alt={selectedPlayer.name} className="w-14 h-14 rounded-full object-cover border border-slate-200" />
                ) : (
                  <div className="w-14 h-14 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center font-mono text-xl font-bold text-slate-900">
                    #{selectedPlayer.number}
                  </div>
                )}
                <div>
                  <div className="text-[11px] font-mono text-slate-500">
                    #{selectedPlayer.number} · {selectedPlayerMeta?.position || 'Jugador'}
                  </div>
                  <h3 className="text-[17px] font-bold text-slate-900">{selectedPlayer.name}</h3>
                </div>
              </div>
              <button onClick={onClosePlayerModal} className="text-slate-400 hover:text-slate-900 p-1.5 rounded-md cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2.5 pt-4 font-mono tabular-nums">
              {[
                { label: 'Partidos / Tit.', val: `${selectedPlayer.matches} / ${selectedPlayer.starts}`, cls: 'text-slate-900' },
                { label: 'Minutos', val: `${selectedPlayer.minutesPlayed}'`, cls: 'text-slate-900' },
                { label: 'Goles / Asist.', val: `${selectedPlayer.goals} / ${selectedPlayer.assists}`, cls: 'text-[#059669]' },
                { label: 'Tiros (TP / TF)', val: `${selectedPlayer.shotsOnTarget} / ${selectedPlayer.shotsOffTarget}`, cls: 'text-slate-900' },
                { label: 'Faltas / F.J.', val: `${selectedPlayer.fouls} / ${selectedPlayer.offsides}`, cls: 'text-amber-600' },
                { label: 'Nota Media', val: String(selectedPlayer.averageRating), cls: 'text-amber-700' },
              ].map(card => (
                <div key={card.label} className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-center">
                  <div className="text-[10px] text-slate-500 uppercase">{card.label}</div>
                  <div className={`text-[15px] font-bold mt-0.5 ${card.cls}`}>{card.val}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
