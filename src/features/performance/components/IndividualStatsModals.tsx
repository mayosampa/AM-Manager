import React from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import type { EnrichedPlayerPerformanceRow } from '../domain/statsCatalog';
import { StatsCatalogConfigPanel } from './StatsCatalogConfigPanel';

interface IndividualStatsModalsProps {
  isColumnsModalOpen: boolean;
  onCloseColumnsModal: () => void;
  selectedPlayer: EnrichedPlayerPerformanceRow | null;
  selectedPlayerMeta?: { photoUrl?: string; position?: string; number?: number; name?: string };
  onClosePlayerModal: () => void;
}

export const IndividualStatsModals: React.FC<IndividualStatsModalsProps> = ({
  isColumnsModalOpen,
  onCloseColumnsModal,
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
            className="bg-white border border-slate-200 rounded-xl w-full max-w-3xl overflow-hidden shadow-xl flex flex-col max-h-[88vh]"
            onClick={e => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50 shrink-0">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-[#059669]" />
                <h3 className="text-[14px] font-bold text-slate-900">Configurar Columnas de Rendimiento</h3>
              </div>
              <button type="button" onClick={onCloseColumnsModal} className="text-slate-400 hover:text-slate-900 p-1 rounded-md cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto custom-scrollbar">
              <StatsCatalogConfigPanel compact />
            </div>
            <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex justify-end shrink-0">
              <button
                type="button"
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
              <button type="button" onClick={onClosePlayerModal} className="text-slate-400 hover:text-slate-900 p-1.5 rounded-md cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2.5 pt-4 font-mono tabular-nums">
              {[
                { label: 'PJ / Tit.', val: `${selectedPlayer.pj} / ${selectedPlayer.starts}`, cls: 'text-slate-900' },
                { label: 'Minutos', val: `${selectedPlayer.minutes}'`, cls: 'text-slate-900' },
                { label: 'Goles / Asist.', val: `${selectedPlayer.goals} / ${selectedPlayer.assists}`, cls: 'text-[#059669]' },
                { label: "Bal./90'", val: selectedPlayer.balancePer90 !== null ? `${selectedPlayer.balancePer90 > 0 ? '+' : ''}${selectedPlayer.balancePer90.toFixed(2)}` : '—', cls: 'text-slate-900' },
                { label: 'Ciclo TA', val: `${selectedPlayer.cycleYellows}/${selectedPlayer.cycleLimit}`, cls: selectedPlayer.disciplineStatus !== 'normal' ? 'text-amber-700' : 'text-slate-900' },
                { label: 'Valoración', val: selectedPlayer.rating > 0 ? selectedPlayer.rating.toFixed(1) : '—', cls: 'text-amber-700' },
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
