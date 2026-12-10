import React from 'react';
import { ArrowUpDown, ChevronDown, ChevronUp } from 'lucide-react';
import {
  formatPerformanceCellValue,
  STATS_CATALOG_ITEMS,
  type EnrichedPlayerPerformanceRow,
  type PerformanceColumnKey,
  type PerformanceStatsConfig,
} from '../domain/statsCatalog';

export type IndividualSortKey = 'number' | 'name' | PerformanceColumnKey;

interface PlayerMeta { photoUrl?: string; position?: string; number?: number; name?: string; }

interface IndividualStatsTableProps {
  sortedRows: EnrichedPlayerPerformanceRow[];
  statsConfig: PerformanceStatsConfig;
  playerLookup: Map<string, PlayerMeta>;
  sortKey: IndividualSortKey;
  sortDesc: boolean;
  onSort: (key: IndividualSortKey) => void;
  onSelectPlayer: (playerId: string) => void;
}

const SortableHeader: React.FC<{
  label: string;
  title?: string;
  k: IndividualSortKey;
  sortKey: IndividualSortKey;
  sortDesc: boolean;
  onSort: (key: IndividualSortKey) => void;
  stickyClass?: string;
}> = ({ label, title, k, sortKey, sortDesc, onSort, stickyClass }) => {
  const isActive = sortKey === k;
  return (
    <th
      onClick={() => onSort(k)}
      title={title}
      className={`px-3 py-3 text-left font-bold cursor-pointer select-none whitespace-nowrap transition-colors sticky top-0 bg-slate-50 shadow-xs text-[11px] uppercase tracking-[0.05em] border-b border-slate-200 ${
        isActive ? 'text-[#059669]' : 'text-slate-500 hover:text-slate-900'
      } ${stickyClass || 'z-20'}`}
    >
      <div className="flex items-center gap-1">
        <span>{label}</span>
        {isActive ? (
          sortDesc ? <ChevronDown className="w-3.5 h-3.5 text-[#059669]" /> : <ChevronUp className="w-3.5 h-3.5 text-[#059669]" />
        ) : (
          <ArrowUpDown className="w-3 h-3 opacity-35" />
        )}
      </div>
    </th>
  );
};

function renderCellContent(row: EnrichedPlayerPerformanceRow, key: PerformanceColumnKey) {
  if (key === 'yellowCycle') {
    const ratio = `${row.cycleYellows}/${row.cycleLimit}`;
    if (row.disciplineStatus === 'sancionado') {
      return (
        <span className="inline-flex items-center gap-1 font-sans">
          <span className="font-mono font-semibold text-red-700">{ratio}</span>
          <span className="px-1.5 py-0.5 rounded bg-red-50 border border-red-200 text-red-700 text-[10px] font-semibold">Sancionado</span>
        </span>
      );
    }
    if (row.disciplineStatus === 'apercibido') {
      return (
        <span className="inline-flex items-center gap-1 font-sans">
          <span className="font-mono font-semibold text-amber-700">{ratio}</span>
          <span className="px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-semibold">Apercibido</span>
        </span>
      );
    }
    return <span className="text-slate-600">{ratio}</span>;
  }

  const text = formatPerformanceCellValue(row, key);
  if (key === 'balancePer90' || key === 'onOff' || key === 'deltaPtsPer90') {
    const num = key === 'balancePer90' ? row.balancePer90 : key === 'onOff' ? row.onOff : row.deltaPtsPer90;
    if (num === null) return <span className="text-slate-400">—</span>;
    const tone = num > 0 ? 'text-[#059669] bg-emerald-50 border-emerald-200' : num < 0 ? 'text-red-700 bg-red-50 border-red-200' : 'text-slate-600 bg-slate-50 border-slate-200';
    return <span className={`inline-block px-1.5 py-0.5 rounded border text-[11.5px] font-semibold ${tone}`}>{text}</span>;
  }

  const colorMap: Partial<Record<PerformanceColumnKey, string>> = {
    pj: 'text-slate-900 font-semibold',
    minutes: 'text-slate-900 font-semibold',
    goals: 'text-[#059669] font-semibold',
    assists: 'text-sky-600 font-medium',
    ga: 'text-slate-900 font-semibold',
    yellows: 'text-amber-600',
    reds: 'text-red-600',
    rating: 'text-slate-900 font-semibold',
  };
  return <span className={colorMap[key] || 'text-slate-600'}>{text}</span>;
}

export const IndividualStatsTable: React.FC<IndividualStatsTableProps> = ({
  sortedRows, statsConfig, playerLookup, sortKey, sortDesc, onSort, onSelectPlayer,
}) => {
  const activeCols = STATS_CATALOG_ITEMS.filter(item => statsConfig.columns[item.key]);

  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
      <div className="overflow-x-auto overflow-y-auto custom-scrollbar max-h-[calc(100vh-240px)] w-full">
        <table className="w-full min-w-max text-left border-collapse tabular-nums">
          <thead className="sticky top-0 z-20 bg-slate-50">
            <tr className="border-b border-slate-200">
              <SortableHeader label="Dorsal" k="number" sortKey={sortKey} sortDesc={sortDesc} onSort={onSort} stickyClass="left-0 z-30 border-r border-slate-200/70" />
              <SortableHeader label="Jugador" k="name" sortKey={sortKey} sortDesc={sortDesc} onSort={onSort} stickyClass="left-[72px] z-30 border-r border-slate-200/70 shadow-[2px_0_4px_rgba(15,23,42,0.06)]" />
              {activeCols.map(col => (
                <SortableHeader key={col.key} label={col.shortLabel} title={col.label} k={col.key} sortKey={sortKey} sortDesc={sortDesc} onSort={onSort} />
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-[13px] font-mono tabular-nums">
            {sortedRows.map((row, idx) => {
              const pMeta = playerLookup.get(String(row.playerId));
              return (
                <tr key={row.playerId || idx} onClick={() => onSelectPlayer(String(row.playerId))} className="hover:bg-slate-50/80 transition-colors cursor-pointer" title="Clic para ver ficha estadística del jugador">
                  <td className="px-3 py-2.5 font-semibold text-slate-500 sticky left-0 bg-white z-10 border-r border-slate-100">
                    {row.number !== undefined ? row.number : '-'}
                  </td>
                  <td className="px-3 py-2.5 font-sans font-semibold text-slate-900 whitespace-nowrap sticky left-[72px] bg-white z-10 border-r border-slate-100 shadow-[2px_0_4px_rgba(15,23,42,0.05)]">
                    <div className="flex items-center gap-2.5">
                      {pMeta?.photoUrl ? (
                        <img src={pMeta.photoUrl} alt={row.name} className="w-6 h-6 rounded-full object-cover border border-slate-200 shrink-0" />
                      ) : (
                        <span className="w-6 h-6 rounded-full bg-slate-100 border border-slate-200 font-mono text-[10px] font-semibold text-slate-600 flex items-center justify-center shrink-0">
                          {row.number ?? '-'}
                        </span>
                      )}
                      <span className="truncate">{row.name}</span>
                    </div>
                  </td>
                  {activeCols.map(col => (
                    <td key={col.key} className="px-3 py-2.5 whitespace-nowrap">
                      {renderCellContent(row, col.key)}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
