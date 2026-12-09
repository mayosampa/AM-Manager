import React, { useMemo, useState } from 'react';
import { ArrowUpDown, ChevronDown, ChevronUp } from 'lucide-react';
import type { ImpactRoleSplit, OnPitchImpactReport, PlayerOnPitchImpact } from '../domain/onPitchImpactCalculator';

interface ImpactGeneralTableProps {
  report: OnPitchImpactReport;
  minMinutes: number;
}

type TableSortKey =
  | 'number' | 'name' | 'position' | 'minutes' | 'gf' | 'gc'
  | 'gfPer90' | 'gcPer90' | 'balancePer90' | 'onOffBalancePer90'
  | 'deltaPoints' | 'deltaPointsPer90' | 'gaPer90';

const SPLIT_TABS: Array<{ id: ImpactRoleSplit; label: string }> = [
  { id: 'all', label: 'Acumulado' },
  { id: 'starter', label: 'Titulares' },
  { id: 'sub', label: 'Suplentes' },
];

const COLUMNS: Array<{ label: string; k: TableSortKey; sticky?: boolean }> = [
  { label: 'Jugador', k: 'name', sticky: true },
  { label: 'Dorsal', k: 'number' },
  { label: 'Pos.', k: 'position' },
  { label: 'Min', k: 'minutes' },
  { label: 'GF', k: 'gf' },
  { label: 'GC', k: 'gc' },
  { label: "GF/90'", k: 'gfPer90' },
  { label: "GC/90'", k: 'gcPer90' },
  { label: "Bal./90'", k: 'balancePer90' },
  { label: 'On/Off', k: 'onOffBalancePer90' },
  { label: 'Δ pts', k: 'deltaPoints' },
  { label: "Δ pts/90'", k: 'deltaPointsPer90' },
  { label: "G+A/90'", k: 'gaPer90' },
];

const fmt = (n: number, signed = false) => `${signed && n > 0 ? '+' : ''}${n.toFixed(2)}`;
const badgeClass = (n: number | null) =>
  n === null
    ? 'bg-slate-100 text-slate-500 border-slate-200'
    : n > 0.005
    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
    : n < -0.005
    ? 'bg-red-50 text-red-700 border-red-200'
    : 'bg-slate-100 text-slate-600 border-slate-200';

export const ImpactGeneralTable: React.FC<ImpactGeneralTableProps> = ({ report, minMinutes }) => {
  const [split, setSplit] = useState<ImpactRoleSplit>('all');
  const [sortKey, setSortKey] = useState<TableSortKey>('balancePer90');
  const [sortDesc, setSortDesc] = useState(true);

  const handleSort = (key: TableSortKey) => {
    if (sortKey === key) setSortDesc(prev => !prev);
    else {
      setSortKey(key);
      setSortDesc(key !== 'gcPer90' && key !== 'number' && key !== 'name' && key !== 'position');
    }
  };

  const rows = useMemo(() => {
    const withMins = report.players.filter(p => p[split].minutes > 0);
    return [...withMins].sort((a, b) => {
      const sa = a[split];
      const sb = b[split];
      const read = (p: PlayerOnPitchImpact, s: typeof sa): string | number => {
        if (sortKey === 'number') return p.number;
        if (sortKey === 'name') return p.name;
        if (sortKey === 'position') return p.position;
        if (sortKey === 'onOffBalancePer90') return s.onOffBalancePer90 ?? -9999;
        return s[sortKey];
      };
      const va = read(a, sa);
      const vb = read(b, sb);
      if (typeof va === 'string' && typeof vb === 'string') return sortDesc ? vb.localeCompare(va) : va.localeCompare(vb);
      const diff = Number(va) - Number(vb);
      return diff !== 0 ? (sortDesc ? -diff : diff) : sb.minutes - sa.minutes;
    });
  }, [report.players, split, sortKey, sortDesc]);

  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center bg-white border border-slate-200 rounded-lg p-0.5 text-[12px]">
          {SPLIT_TABS.map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSplit(tab.id)}
              className={`px-3 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                split === tab.id ? 'bg-[#059669] text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <span className="text-[11px] text-slate-500">
          Filas tenues: menos de <strong className="font-mono tabular-nums text-slate-700">{minMinutes}'</strong> · Tooltip en On/Off con detalle GF/GC.
        </span>
      </div>

      {rows.length === 0 ? (
        <div className="p-8 text-center text-[13px] text-slate-500">
          No hay minutos registrados en el bloque seleccionado ({SPLIT_TABS.find(t => t.id === split)?.label}).
        </div>
      ) : (
        <div className="overflow-x-auto max-h-[65vh] custom-scrollbar">
          <table className="w-full min-w-max border-collapse text-[12.5px] font-mono tabular-nums">
            <thead>
              <tr>
                {COLUMNS.map(col => {
                  const active = sortKey === col.k;
                  return (
                    <th
                      key={col.k}
                      onClick={() => handleSort(col.k)}
                      className={`px-3 py-2.5 text-left text-[10.5px] font-bold uppercase tracking-wider cursor-pointer select-none whitespace-nowrap sticky top-0 border-b border-slate-200 bg-slate-50 ${
                        col.sticky ? 'left-0 z-30 shadow-[2px_0_4px_rgba(15,23,42,0.06)]' : 'z-20'
                      } ${active ? 'text-[#059669]' : 'text-slate-500 hover:text-slate-900'}`}
                    >
                      <span className="inline-flex items-center gap-1">
                        {col.label}
                        {active ? (sortDesc ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />) : <ArrowUpDown className="w-2.5 h-2.5 opacity-35" />}
                      </span>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map(p => {
                const s = p[split];
                const onOffTip = s.onOffBalancePer90 !== null
                  ? `Sin él (${Math.round(s.offMinutes)}'): Bal ${fmt(s.offBalancePer90 || 0, true)} | Dif. GF/90': ${fmt(s.onOffGfPer90 || 0, true)} | Dif. GC/90': ${fmt(s.onOffGcPer90 || 0, true)}`
                  : `Sin muestra suficiente fuera del campo (${Math.round(s.offMinutes)}' < 30')`;
                return (
                  <tr key={p.playerId} className={`hover:bg-slate-50/80 transition-colors ${s.minutes < minMinutes ? 'opacity-65' : ''}`}>
                    <td className="px-3 py-2 font-sans font-semibold text-slate-900 whitespace-nowrap sticky left-0 bg-white z-10 shadow-[2px_0_4px_rgba(15,23,42,0.05)]">{p.name}</td>
                    <td className="px-3 py-2 text-slate-500 font-semibold">{p.number ? `#${p.number}` : '—'}</td>
                    <td className="px-3 py-2 text-slate-600">{p.position}</td>
                    <td className="px-3 py-2 font-semibold text-slate-900">{Math.round(s.minutes)}'</td>
                    <td className="px-3 py-2 text-emerald-700">{s.gf}</td>
                    <td className="px-3 py-2 text-red-600">{s.gc}</td>
                    <td className="px-3 py-2 text-slate-700">{fmt(s.gfPer90)}</td>
                    <td className="px-3 py-2 text-slate-700">{fmt(s.gcPer90)}</td>
                    <td className="px-3 py-2">
                      <span className={`inline-flex px-2 py-0.5 rounded-md border text-[11.5px] font-bold ${badgeClass(s.balancePer90)}`}>{fmt(s.balancePer90, true)}</span>
                    </td>
                    <td className="px-3 py-2" title={onOffTip}>
                      <span className={`inline-flex px-2 py-0.5 rounded-md border text-[11.5px] font-bold ${badgeClass(s.onOffBalancePer90)}`}>
                        {s.onOffBalancePer90 !== null ? fmt(s.onOffBalancePer90, true) : '—'}
                      </span>
                    </td>
                    <td className={`px-3 py-2 font-semibold ${s.deltaPoints > 0 ? 'text-emerald-700' : s.deltaPoints < 0 ? 'text-red-600' : 'text-slate-500'}`}>
                      {s.deltaPoints > 0 ? `+${s.deltaPoints}` : s.deltaPoints}
                    </td>
                    <td className="px-3 py-2 text-slate-800">{fmt(s.deltaPointsPer90, true)}</td>
                    <td className="px-3 py-2 text-slate-700" title={`Goles: ${s.ownGoals} · Asist.: ${s.ownAssists} · Participación: ${Math.round(s.goalInvolvementPct)}% de los GF`}>
                      {fmt(s.gaPer90)} <span className="text-[10px] text-slate-400">({Math.round(s.goalInvolvementPct)}%)</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-slate-50 border-t-2 border-slate-200 font-bold text-slate-900">
                <td className="px-3 py-2.5 font-sans sticky left-0 bg-slate-50 z-10 shadow-[2px_0_4px_rgba(15,23,42,0.05)]">Media del equipo</td>
                <td className="px-3 py-2.5 text-slate-400">—</td>
                <td className="px-3 py-2.5 text-slate-500">TOTAL</td>
                <td className="px-3 py-2.5">{Math.round(report.totalTeamMinutes)}'</td>
                <td className="px-3 py-2.5 text-emerald-700">{report.totalTeamGF}</td>
                <td className="px-3 py-2.5 text-red-600">{report.totalTeamGC}</td>
                <td className="px-3 py-2.5">{fmt(report.teamAvgGfPer90)}</td>
                <td className="px-3 py-2.5">{fmt(report.teamAvgGcPer90)}</td>
                <td className="px-3 py-2.5">{fmt(report.teamAvgBalancePer90, true)}</td>
                <td className="px-3 py-2.5 text-slate-400">—</td>
                <td className="px-3 py-2.5 text-slate-400">—</td>
                <td className="px-3 py-2.5">{fmt(report.teamAvgDeltaPointsPer90, true)}</td>
                <td className="px-3 py-2.5 text-slate-400">—</td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </div>
  );
};
