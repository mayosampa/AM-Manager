import React from 'react';
import { Users } from 'lucide-react';
import type { PositionBucketSummary } from '../domain/onPitchImpactCalculator';

interface ImpactByPositionGridProps {
  byPosition: PositionBucketSummary[];
  minMinutes: number;
}

const fmt = (n: number, signed = false) => `${signed && n > 0 ? '+' : ''}${n.toFixed(2)}`;

export const ImpactByPositionGrid: React.FC<ImpactByPositionGridProps> = ({ byPosition, minMinutes }) => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {byPosition.map(bucket => (
        <div key={bucket.group} className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
          <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[#059669]" />
              <h3 className="text-[13px] font-bold text-slate-900">{bucket.group}</h3>
            </div>
            <span className="font-mono tabular-nums text-[11px] text-slate-500">
              {bucket.players.length} jug.
            </span>
          </div>

          {bucket.players.length === 0 ? (
            <div className="px-4 py-6 text-center text-[12px] text-slate-400">
              Sin minutos registrados en esta línea.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[12px] font-mono tabular-nums">
                <thead className="bg-slate-50/70 text-[10px] uppercase text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="py-2 px-3">Jugador</th>
                    <th className="py-2 px-2 text-right">Min</th>
                    <th className="py-2 px-2 text-right">GF/90'</th>
                    <th className="py-2 px-2 text-right">GC/90'</th>
                    <th className="py-2 px-2 text-right">Bal/90'</th>
                    <th className="py-2 px-2 text-right">On/Off</th>
                    <th className="py-2 px-3 text-right">Δpts/90'</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {bucket.players.map(p => {
                    const s = p.all;
                    const belowMin = s.minutes < minMinutes;
                    return (
                      <tr key={p.playerId} className={`hover:bg-slate-50/70 ${belowMin ? 'opacity-60' : ''}`}>
                        <td className="py-2 px-3 font-sans font-semibold text-slate-900 whitespace-nowrap">
                          <span className="font-mono text-[11px] text-slate-400 mr-1.5">#{p.number || '-'}</span>
                          {p.name}
                        </td>
                        <td className="py-2 px-2 text-right text-slate-700">{Math.round(s.minutes)}'</td>
                        <td className="py-2 px-2 text-right text-emerald-700">{fmt(s.gfPer90)}</td>
                        <td className="py-2 px-2 text-right text-red-600">{fmt(s.gcPer90)}</td>
                        <td className="py-2 px-2 text-right">
                          <span
                            className={`px-1.5 py-0.5 rounded font-bold text-[11px] ${
                              s.balancePer90 > 0.005
                                ? 'bg-emerald-50 text-emerald-700'
                                : s.balancePer90 < -0.005
                                ? 'bg-red-50 text-red-700'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {fmt(s.balancePer90, true)}
                          </span>
                        </td>
                        <td className="py-2 px-2 text-right text-slate-700">
                          {s.onOffBalancePer90 !== null ? fmt(s.onOffBalancePer90, true) : '—'}
                        </td>
                        <td className="py-2 px-3 text-right text-slate-700">{fmt(s.deltaPointsPer90, true)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ))}
    </div>
  );
};
