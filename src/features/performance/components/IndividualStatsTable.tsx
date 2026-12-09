import React from 'react';
import { ArrowUpDown, ChevronDown, ChevronUp } from 'lucide-react';
import type { PlayerStatsAggregated } from '../../../hooks/useTeamStats';
import type { StatMetricsConfig } from '../../../types';

export type IndividualSortKey = keyof PlayerStatsAggregated;

interface PlayerMeta {
  photoUrl?: string;
  position?: string;
  number?: number;
  name?: string;
}

interface IndividualStatsTableProps {
  sortedStats: PlayerStatsAggregated[];
  effectiveCols: StatMetricsConfig;
  playerLookup: Map<string, PlayerMeta>;
  sortKey: IndividualSortKey;
  sortDesc: boolean;
  onSort: (key: IndividualSortKey) => void;
  onSelectPlayer: (playerId: string) => void;
}

export const IndividualStatsTable: React.FC<IndividualStatsTableProps> = ({
  sortedStats,
  effectiveCols,
  playerLookup,
  sortKey,
  sortDesc,
  onSort,
  onSelectPlayer,
}) => {
  const SortableHeader = ({ label, k, stickyClass }: { label: string; k: IndividualSortKey; stickyClass?: string }) => {
    const isActive = sortKey === k;
    return (
      <th
        onClick={() => onSort(k)}
        className={`px-3 py-3 text-left font-bold cursor-pointer select-none whitespace-nowrap transition-colors sticky top-0 bg-slate-50 shadow-xs text-[11px] uppercase tracking-[0.05em] border-b border-slate-200 ${
          isActive ? 'text-[#059669]' : 'text-slate-500 hover:text-slate-900'
        } ${stickyClass || 'z-20'}`}
      >
        <div className="flex items-center gap-1.5">
          {label}
          {isActive ? (
            sortDesc ? <ChevronDown className="w-3.5 h-3.5 text-[#059669]" /> : <ChevronUp className="w-3.5 h-3.5 text-[#059669]" />
          ) : (
            <ArrowUpDown className="w-3 h-3 opacity-35" />
          )}
        </div>
      </th>
    );
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
      <div className="overflow-x-auto overflow-y-auto custom-scrollbar max-h-[calc(100vh-240px)] w-full">
        <table className="w-full min-w-max text-left border-collapse tabular-nums">
          <thead className="sticky top-0 z-20 bg-slate-50">
            <tr className="border-b border-slate-200">
              <SortableHeader label="Dorsal" k="number" stickyClass="left-0 z-30 border-r border-slate-200/70" />
              <SortableHeader label="Jugador" k="name" stickyClass="left-[72px] z-30 border-r border-slate-200/70 shadow-[2px_0_4px_rgba(15,23,42,0.06)]" />
              <SortableHeader label="Conv." k="callUps" />
              <SortableHeader label="Tit." k="starts" />
              <SortableHeader label="Part." k="matches" />
              {effectiveCols.minutes !== false && (
                <>
                  <SortableHeader label="Min." k="minutesPlayed" />
                  <SortableHeader label="Min/P" k="avgMinutes" />
                  <SortableHeader label="% Min." k="minPercentage" />
                </>
              )}
              <SortableHeader label="Ban." k="benchStarts" />
              <SortableHeader label="Cap." k="captaincies" />
              <SortableHeader label="% Ent." k="trainingAttendance" />
              {effectiveCols.cleanSheets !== false && <SortableHeader label="P.0" k="cleanSheets" />}
              <SortableHeader label="Goles" k="goals" />
              {effectiveCols.assists !== false && <SortableHeader label="Asist." k="assists" />}
              {effectiveCols.shotsOnTarget !== false && <SortableHeader label="T.P." k="shotsOnTarget" />}
              {effectiveCols.shotsOffTarget !== false && <SortableHeader label="T.F." k="shotsOffTarget" />}
              {effectiveCols.fouls !== false && <SortableHeader label="Falt." k="fouls" />}
              {effectiveCols.offsides !== false && <SortableHeader label="F.J." k="offsides" />}
              {effectiveCols.cards !== false && (
                <>
                  <SortableHeader label="Ama." k="yellows" />
                  <SortableHeader label="Roj." k="reds" />
                </>
              )}
              <SortableHeader label="Nota" k="averageRating" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-[13px] font-mono tabular-nums">
            {sortedStats.map((p, idx) => {
              const pMeta = playerLookup.get(String(p.playerId));
              return (
                <tr
                  key={p.playerId || idx}
                  onClick={() => onSelectPlayer(String(p.playerId))}
                  className="hover:bg-slate-50/80 transition-colors cursor-pointer"
                  title="Clic para ver ficha estadística del jugador"
                >
                  <td className="px-3 py-2.5 font-semibold text-slate-500 sticky left-0 bg-white z-10 border-r border-slate-100">
                    {p.number !== undefined ? p.number : '-'}
                  </td>
                  <td className="px-3 py-2.5 font-sans font-semibold text-slate-900 whitespace-nowrap sticky left-[72px] bg-white z-10 border-r border-slate-100 shadow-[2px_0_4px_rgba(15,23,42,0.05)]">
                    <div className="flex items-center gap-2.5">
                      {pMeta?.photoUrl ? (
                        <img
                          src={pMeta.photoUrl}
                          alt={p.name}
                          className="w-6 h-6 rounded-full object-cover border border-slate-200 shrink-0"
                        />
                      ) : (
                        <span className="w-6 h-6 rounded-full bg-slate-100 border border-slate-200 font-mono text-[10px] font-semibold text-slate-600 flex items-center justify-center shrink-0">
                          {p.number ?? '-'}
                        </span>
                      )}
                      <span className="truncate">{p.name}</span>
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-slate-600">{p.callUps}</td>
                  <td className="px-3 py-2.5 text-slate-600">{p.starts}</td>
                  <td className="px-3 py-2.5 text-slate-900 font-semibold">{p.matches}</td>
                  {effectiveCols.minutes !== false && (
                    <>
                      <td className="px-3 py-2.5 text-slate-900 font-semibold">{p.minutesPlayed}'</td>
                      <td className="px-3 py-2.5 text-slate-600">{p.avgMinutes}'</td>
                      <td className="px-3 py-2.5 text-slate-600">{p.minPercentage}%</td>
                    </>
                  )}
                  <td className="px-3 py-2.5 text-slate-500">{p.benchStarts}</td>
                  <td className="px-3 py-2.5 text-slate-500">{p.captaincies}</td>
                  <td className="px-3 py-2.5 text-slate-600">{p.trainingAttendance}%</td>
                  {effectiveCols.cleanSheets !== false && <td className="px-3 py-2.5 text-slate-600">{p.cleanSheets}</td>}
                  <td className="px-3 py-2.5 text-[#059669] font-semibold">{p.goals}</td>
                  {effectiveCols.assists !== false && <td className="px-3 py-2.5 text-sky-600">{p.assists}</td>}
                  {effectiveCols.shotsOnTarget !== false && <td className="px-3 py-2.5 text-slate-600">{p.shotsOnTarget}</td>}
                  {effectiveCols.shotsOffTarget !== false && <td className="px-3 py-2.5 text-slate-500">{p.shotsOffTarget}</td>}
                  {effectiveCols.fouls !== false && <td className="px-3 py-2.5 text-slate-500">{p.fouls}</td>}
                  {effectiveCols.offsides !== false && <td className="px-3 py-2.5 text-amber-600">{p.offsides}</td>}
                  {effectiveCols.cards !== false && (
                    <>
                      <td className="px-3 py-2.5 text-amber-600">{p.yellows}</td>
                      <td className="px-3 py-2.5 text-red-600">{p.reds}</td>
                    </>
                  )}
                  <td className="px-3 py-2.5 text-slate-900 font-semibold">{p.averageRating}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
