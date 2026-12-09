import React from 'react';
import { Award, ShieldCheck, Sparkles, TrendingDown, TrendingUp } from 'lucide-react';
import type { OnPitchImpactReport, RankingEntry } from '../domain/onPitchImpactCalculator';
import { ImpactQuadrantChart } from './ImpactQuadrantChart';

interface ImpactScatterAndTop5Props {
  report: OnPitchImpactReport;
  minMinutes: number;
}

const fmtVal = (v: number, signed: boolean) => `${signed && v > 0 ? '+' : ''}${v.toFixed(2)}`;

export const ImpactScatterAndTop5: React.FC<ImpactScatterAndTop5Props> = ({ report, minMinutes }) => {
  const { differentialFactor, defensiveRock, bestSuperSub } = report.highlights;

  const renderEntryList = (items: RankingEntry[], signed: boolean, tone: 'good' | 'bad') =>
    items.length === 0 ? (
      <p className="text-[11.5px] text-slate-400 py-2">Sin muestra suficiente</p>
    ) : (
      <div className="divide-y divide-slate-100">
        {items.map((item, idx) => (
          <div key={item.playerId} className="py-1.5 flex items-center justify-between gap-2 text-[12px]">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="font-mono tabular-nums text-[10.5px] text-slate-400 w-4">{idx + 1}.</span>
              <span className="font-mono text-[11px] font-bold text-slate-500">#{item.number || '-'}</span>
              <span className="font-semibold text-slate-800 truncate">{item.name}</span>
              <span className="text-[10.5px] font-mono tabular-nums text-slate-400 shrink-0">{Math.round(item.minutes)}'</span>
            </div>
            <span
              className={`font-mono tabular-nums font-bold px-1.5 py-0.5 rounded text-[11px] shrink-0 ${
                tone === 'good' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
              }`}
            >
              {fmtVal(item.value, signed)}
            </span>
          </div>
        ))}
      </div>
    );

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[#059669]">
            <Sparkles className="w-4 h-4" /> Factor Diferencial
          </div>
          {differentialFactor ? (
            <div className="mt-2">
              <div className="text-[15px] font-bold text-slate-900">
                #{differentialFactor.number} {differentialFactor.name}
              </div>
              <div className="font-mono tabular-nums text-[12px] text-slate-600 mt-0.5">
                On/Off{' '}
                <strong className="text-[#059669]">
                  {fmtVal(differentialFactor.all.onOffBalancePer90 || 0, true)}
                </strong>{' '}
                · {Math.round(differentialFactor.all.minutes)}'
              </div>
            </div>
          ) : (
            <p className="text-[12px] text-slate-400 mt-2">Sin jugador ≥ {minMinutes}' con ≥ 30' fuera.</p>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-sky-700">
            <ShieldCheck className="w-4 h-4" /> Seguro Defensivo
          </div>
          {defensiveRock ? (
            <div className="mt-2">
              <div className="text-[15px] font-bold text-slate-900">
                #{defensiveRock.number} {defensiveRock.name}
              </div>
              <div className="font-mono tabular-nums text-[12px] text-slate-600 mt-0.5">
                GC/90' <strong className="text-sky-700">{defensiveRock.all.gcPer90.toFixed(2)}</strong> ·{' '}
                {Math.round(defensiveRock.all.minutes)}'
              </div>
            </div>
          ) : (
            <p className="text-[12px] text-slate-400 mt-2">Sin jugador con al menos {minMinutes}'.</p>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-amber-700">
            <Award className="w-4 h-4" /> Mejor Revulsivo
          </div>
          {bestSuperSub ? (
            <div className="mt-2">
              <div className="text-[15px] font-bold text-slate-900">
                #{bestSuperSub.number} {bestSuperSub.name}
              </div>
              <div className="font-mono tabular-nums text-[12px] text-slate-600 mt-0.5">
                Bal/90' <strong className="text-amber-700">{fmtVal(bestSuperSub.sub.balancePer90, true)}</strong> · Δpts/90'{' '}
                {fmtVal(bestSuperSub.sub.deltaPointsPer90, true)} ({Math.round(bestSuperSub.sub.minutes)}')
              </div>
            </div>
          ) : (
            <p className="text-[12px] text-slate-400 mt-2">Requiere al menos 45' saliendo desde el banquillo.</p>
          )}
        </div>
      </div>

      <ImpactQuadrantChart
        players={report.players}
        minMinutes={minMinutes}
        teamAvgGfPer90={report.teamAvgGfPer90}
        teamAvgGcPer90={report.teamAvgGcPer90}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {report.rankings.map(rank => {
          const signed = rank.metricKey !== 'gfPer90' && rank.metricKey !== 'gcPer90';
          return (
            <div key={rank.metricKey} className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
              <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                <h4 className="text-[12.5px] font-bold text-slate-900">{rank.label}</h4>
                <span className="text-[10.5px] font-mono text-slate-500">Top 5 vs. 5 Peores</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
                <div className="p-3">
                  <div className="text-[10.5px] font-bold uppercase text-[#059669] flex items-center gap-1 mb-1">
                    <TrendingUp className="w-3.5 h-3.5" /> Mejores
                  </div>
                  {renderEntryList(rank.best, signed, 'good')}
                </div>
                <div className="p-3">
                  <div className="text-[10.5px] font-bold uppercase text-red-600 flex items-center gap-1 mb-1">
                    <TrendingDown className="w-3.5 h-3.5" /> Margen de mejora
                  </div>
                  {renderEntryList(rank.worst, signed, 'bad')}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
