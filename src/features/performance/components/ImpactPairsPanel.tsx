import React, { useMemo, useState } from 'react';
import { Link2, TrendingDown, TrendingUp } from 'lucide-react';
import type { PairChemistryItem, PairLineCategory } from '../domain/onPitchImpactCalculator';

interface ImpactPairsPanelProps {
  pairs: PairChemistryItem[];
  minSharedMinutes: number;
  onChangeMinSharedMinutes: (val: number) => void;
}

type PairFilter = 'all' | 'defensas' | 'medios' | 'ataque';

const LINE_FILTERS: Array<{ id: PairFilter; label: string }> = [
  { id: 'all', label: 'Todas' },
  { id: 'defensas', label: 'Defensas' },
  { id: 'medios', label: 'Centro del Campo' },
  { id: 'ataque', label: 'Ataque' },
];

const LINE_LABEL: Record<PairLineCategory, string> = {
  defensas: 'Defensa',
  medios: 'Medios',
  ataque: 'Ataque',
  mixta: 'Mixta',
};

const fmt = (n: number, signed = false) => `${signed && n > 0 ? '+' : ''}${n.toFixed(2)}`;

export const ImpactPairsPanel: React.FC<ImpactPairsPanelProps> = ({
  pairs,
  minSharedMinutes,
  onChangeMinSharedMinutes,
}) => {
  const [lineFilter, setLineFilter] = useState<PairFilter>('all');

  const filtered = useMemo(() => {
    return pairs.filter(p => {
      if (p.sharedMinutes < minSharedMinutes) return false;
      if (lineFilter !== 'all' && p.lineCategory !== lineFilter) return false;
      return true;
    });
  }, [pairs, minSharedMinutes, lineFilter]);

  const bestPairs = useMemo(() => filtered.slice(0, 10), [filtered]);

  const worstPairs = useMemo(() => {
    const bestKeys = new Set(bestPairs.map(p => p.pairKey));
    const rev = [...filtered].reverse();
    const candidates = filtered.length > 10 ? rev.filter(p => !bestKeys.has(p.pairKey)) : rev.slice(0, Math.floor(filtered.length / 2));
    return candidates.slice(0, 10);
  }, [filtered, bestPairs]);

  const renderPairCard = (pair: PairChemistryItem, tone: 'good' | 'bad') => (
    <div key={pair.pairKey} className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[12px] hover:bg-slate-50/70">
      <div className="min-w-0">
        <div className="font-semibold text-slate-900 flex flex-wrap items-center gap-1.5">
          <span>#{pair.playerANumber} {pair.playerAName}</span>
          <span className="text-[#059669] font-bold">+</span>
          <span>#{pair.playerBNumber} {pair.playerBName}</span>
          <span className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-slate-600 font-mono text-[9.5px] uppercase">
            {LINE_LABEL[pair.lineCategory]}
          </span>
        </div>
        <div className="font-mono tabular-nums text-[11px] text-slate-500 mt-0.5">
          {Math.round(pair.sharedMinutes)}' juntos ({pair.matchesTogether} part.) · GF/90' {fmt(pair.gfPer90)} · GC/90' {fmt(pair.gcPer90)}
        </div>
      </div>

      <div className="flex items-center gap-2 font-mono tabular-nums shrink-0">
        <span
          className={`px-2 py-0.5 rounded-md border font-bold text-[11.5px] ${
            tone === 'good'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          Bal {fmt(pair.balancePer90, true)}
        </span>
        <span className="text-[11px] text-slate-600 font-semibold">
          Δpts/90' {fmt(pair.deltaPointsPer90, true)}
        </span>
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <Link2 className="w-4 h-4 text-[#059669] mr-1" />
          {LINE_FILTERS.map(f => (
            <button
              key={f.id}
              type="button"
              onClick={() => setLineFilter(f.id)}
              className={`px-3 py-1 rounded-lg text-[12px] font-semibold border transition-colors cursor-pointer ${
                lineFilter === f.id
                  ? 'bg-[#059669] border-[#059669] text-white'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <label className="flex items-center gap-2 text-[11.5px] text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1">
          <span className="font-medium">Mín. min juntos:</span>
          <input
            type="number"
            min={0}
            max={3000}
            step={15}
            value={minSharedMinutes}
            onChange={e => onChangeMinSharedMinutes(Math.max(0, Number(e.target.value) || 0))}
            className="w-16 bg-white border border-slate-200 rounded px-1.5 py-0.5 font-mono tabular-nums text-[11.5px] font-bold text-slate-900 text-right focus:border-[#059669] focus:outline-none"
          />
        </label>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-dashed border-slate-300 rounded-xl p-8 text-center text-[13px] text-slate-500">
          No hay parejas con al menos {minSharedMinutes}' compartidos en el filtro actual. Prueba a reducir el mínimo de minutos juntos.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
            <div className="px-4 py-2.5 bg-emerald-50/60 border-b border-emerald-200/70 flex items-center justify-between">
              <h3 className="text-[13px] font-bold text-emerald-800 flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 text-[#059669]" /> Mejores Sociedades
              </h3>
              <span className="font-mono text-[11px] text-emerald-700">Top {bestPairs.length}</span>
            </div>
            <div className="divide-y divide-slate-100">
              {bestPairs.map(pair => renderPairCard(pair, 'good'))}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
            <div className="px-4 py-2.5 bg-red-50/60 border-b border-red-200/70 flex items-center justify-between">
              <h3 className="text-[13px] font-bold text-red-800 flex items-center gap-1.5">
                <TrendingDown className="w-4 h-4 text-red-600" /> Parejas con Margen de Mejora
              </h3>
              <span className="font-mono text-[11px] text-red-700">{worstPairs.length} parejas</span>
            </div>
            {worstPairs.length === 0 ? (
              <div className="p-6 text-center text-[12px] text-slate-400">Necesitas más parejas calificadas para comparar.</div>
            ) : (
              <div className="divide-y divide-slate-100">
                {worstPairs.map(pair => renderPairCard(pair, 'bad'))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
