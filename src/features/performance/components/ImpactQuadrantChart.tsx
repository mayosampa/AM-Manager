import React, { useMemo, useState } from 'react';
import type { PlayerOnPitchImpact } from '../domain/onPitchImpactCalculator';

interface ImpactQuadrantChartProps {
  players: PlayerOnPitchImpact[];
  minMinutes: number;
  teamAvgGfPer90: number;
  teamAvgGcPer90: number;
}

const W = 760;
const H = 370;
const PAD = { top: 28, right: 28, bottom: 44, left: 52 };
const PLOT_W = W - PAD.left - PAD.right;
const PLOT_H = H - PAD.top - PAD.bottom;

export const ImpactQuadrantChart: React.FC<ImpactQuadrantChartProps> = ({
  players,
  minMinutes,
  teamAvgGfPer90,
  teamAvgGcPer90,
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const qualified = useMemo(
    () => players.filter(p => p.all.minutes >= minMinutes && p.all.minutes > 0),
    [players, minMinutes]
  );

  const bounds = useMemo(() => {
    const gfs = [...qualified.map(p => p.all.gfPer90), teamAvgGfPer90];
    const gcs = [...qualified.map(p => p.all.gcPer90), teamAvgGcPer90];
    const maxGf = Math.max(2.5, ...gfs) * 1.12;
    const maxGc = Math.max(2.5, ...gcs) * 1.12;
    const maxMins = Math.max(90, ...qualified.map(p => p.all.minutes));
    return { maxGf, maxGc, maxMins };
  }, [qualified, teamAvgGfPer90, teamAvgGcPer90]);

  const toX = (gf: number) => PAD.left + (Math.min(gf, bounds.maxGf) / bounds.maxGf) * PLOT_W;
  // Eje Y invertido: GC/90' = 0 arriba (mejor defensa), maxGc abajo
  const toY = (gc: number) => PAD.top + (Math.min(gc, bounds.maxGc) / bounds.maxGc) * PLOT_H;

  const avgX = toX(teamAvgGfPer90);
  const avgY = toY(teamAvgGcPer90);
  const activePlayer = qualified.find(p => p.playerId === selectedId) || null;

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-[14px] font-bold text-slate-900">Cuadrante Ataque vs. Defensa (/ 90')</h3>
          <p className="text-[11.5px] text-slate-500">
            Eje X: GF/90' (más a la derecha, más gol) · Eje Y invertido: GC/90' (más arriba, menos encajados). Tamaño proporcional a minutos.
          </p>
        </div>
        <span className="text-[11px] font-mono tabular-nums text-slate-500 bg-slate-50 border border-slate-200 px-2.5 py-1 rounded-lg">
          {qualified.length} jugadores ≥ {minMinutes}'
        </span>
      </div>

      {qualified.length === 0 ? (
        <div className="py-12 text-center text-[12.5px] text-slate-500 border border-dashed border-slate-200 rounded-lg">
          Reduce el filtro de minutos mínimos para visualizar el cuadrante de impacto.
        </div>
      ) : (
        <div className="relative">
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto max-h-[390px] select-none">
            <rect x={PAD.left} y={PAD.top} width={avgX - PAD.left} height={avgY - PAD.top} fill="#F0FDF4" fillOpacity="0.45" />
            <rect x={avgX} y={PAD.top} width={PAD.left + PLOT_W - avgX} height={avgY - PAD.top} fill="#ECFDF5" fillOpacity="0.95" />
            <rect x={PAD.left} y={avgY} width={avgX - PAD.left} height={PAD.top + PLOT_H - avgY} fill="#FEF2F2" fillOpacity="0.55" />
            <rect x={avgX} y={avgY} width={PAD.left + PLOT_W - avgX} height={PAD.top + PLOT_H - avgY} fill="#FFFBEB" fillOpacity="0.65" />

            <rect x={PAD.left} y={PAD.top} width={PLOT_W} height={PLOT_H} fill="none" stroke="#CBD5E1" strokeWidth="1" />

            <line x1={avgX} y1={PAD.top} x2={avgX} y2={PAD.top + PLOT_H} stroke="#64748B" strokeWidth="1.2" strokeDasharray="5 4" />
            <line x1={PAD.left} y1={avgY} x2={PAD.left + PLOT_W} y2={avgY} stroke="#64748B" strokeWidth="1.2" strokeDasharray="5 4" />

            <text x={PAD.left + PLOT_W - 8} y={PAD.top + 16} textAnchor="end" className="fill-emerald-700 text-[10.5px] font-bold">
              Dominio Total
            </text>
            <text x={PAD.left + 8} y={PAD.top + 16} textAnchor="start" className="fill-sky-700 text-[10.5px] font-bold">
              Solidez
            </text>
            <text x={PAD.left + PLOT_W - 8} y={PAD.top + PLOT_H - 8} textAnchor="end" className="fill-amber-700 text-[10.5px] font-bold">
              Ida y Vuelta
            </text>
            <text x={PAD.left + 8} y={PAD.top + PLOT_H - 8} textAnchor="start" className="fill-red-600 text-[10.5px] font-bold">
              Zona de Mejora
            </text>

            {[0, 0.25, 0.5, 0.75, 1].map(frac => {
              const xVal = bounds.maxGf * frac;
              const yVal = bounds.maxGc * frac;
              return (
                <g key={frac}>
                  <text x={toX(xVal)} y={PAD.top + PLOT_H + 16} textAnchor="middle" className="fill-slate-500 text-[10px] font-mono">
                    {xVal.toFixed(1)}
                  </text>
                  <text x={PAD.left - 8} y={toY(yVal) + 3} textAnchor="end" className="fill-slate-500 text-[10px] font-mono">
                    {yVal.toFixed(1)}
                  </text>
                </g>
              );
            })}

            <text x={PAD.left + PLOT_W / 2} y={H - 8} textAnchor="middle" className="fill-slate-600 text-[11px] font-semibold">
              GF / 90' (Media equipo: {teamAvgGfPer90.toFixed(2)})
            </text>
            <text
              x={14}
              y={PAD.top + PLOT_H / 2}
              textAnchor="middle"
              transform={`rotate(-90 14 ${PAD.top + PLOT_H / 2})`}
              className="fill-slate-600 text-[11px] font-semibold"
            >
              GC / 90' invertido (Media: {teamAvgGcPer90.toFixed(2)})
            </text>

            {qualified.map(p => {
              const cx = toX(p.all.gfPer90);
              const cy = toY(p.all.gcPer90);
              const r = 6 + Math.sqrt(p.all.minutes / bounds.maxMins) * 9;
              const isPos = p.all.balancePer90 >= 0;
              const isSelected = selectedId === p.playerId;
              const shortLabel = `${p.number ? `#${p.number} ` : ''}${p.name.split(' ')[0]}`;
              return (
                <g
                  key={p.playerId}
                  onMouseEnter={() => setSelectedId(p.playerId)}
                  onClick={() => setSelectedId(prev => (prev === p.playerId ? null : p.playerId))}
                  className="cursor-pointer"
                >
                  <circle
                    cx={cx}
                    cy={cy}
                    r={isSelected ? r + 2.5 : r}
                    fill={isPos ? '#059669' : '#DC2626'}
                    fillOpacity={isSelected ? 0.95 : 0.72}
                    stroke={isSelected ? '#0F172A' : '#FFFFFF'}
                    strokeWidth={isSelected ? 2 : 1.5}
                  />
                  <text
                    x={cx}
                    y={cy - r - 4}
                    textAnchor="middle"
                    className="fill-slate-800 text-[9.5px] font-semibold pointer-events-none"
                  >
                    {shortLabel}
                  </text>
                </g>
              );
            })}
          </svg>

          {activePlayer && (
            <div className="mt-2 px-3.5 py-2.5 rounded-lg bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[12px]">
              <div className="font-semibold text-slate-900">
                #{activePlayer.number} {activePlayer.name}{' '}
                <span className="text-slate-500 font-normal">({activePlayer.position} · {Math.round(activePlayer.all.minutes)}')</span>
              </div>
              <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums text-[11.5px]">
                <span className="text-emerald-700 font-semibold">GF/90': {activePlayer.all.gfPer90.toFixed(2)}</span>
                <span className="text-red-600 font-semibold">GC/90': {activePlayer.all.gcPer90.toFixed(2)}</span>
                <span className="font-bold text-slate-900">
                  Bal/90': {activePlayer.all.balancePer90 > 0 ? '+' : ''}{activePlayer.all.balancePer90.toFixed(2)}
                </span>
                <span className="text-slate-700">
                  On/Off: {activePlayer.all.onOffBalancePer90 !== null ? `${activePlayer.all.onOffBalancePer90 > 0 ? '+' : ''}${activePlayer.all.onOffBalancePer90.toFixed(2)}` : '—'}
                </span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
