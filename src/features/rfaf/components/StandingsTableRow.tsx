import React from 'react';
import { ArrowUpRight, Flame } from 'lucide-react';
import {
  ComputedStandingRow,
  HeadToHeadTiebreak,
  StandingsFilterMode,
} from '../services/competitionAnalyticsService';
import { getZoneMeta, StandingsZoneConfig } from '../services/leagueProjectionService';

interface StandingsTableRowProps {
  row: ComputedStandingRow;
  totalRows: number;
  zones: StandingsZoneConfig;
  mode: StandingsFilterMode;
  onInspectClub?: (clubName: string) => void;
}

const formPillClass = (ch: 'V' | 'E' | 'D') =>
  ch === 'V'
    ? 'bg-emerald-500/15 text-emerald-700 border-emerald-500/30'
    : ch === 'E'
    ? 'bg-amber-500/15 text-amber-700 border-amber-500/30'
    : 'bg-red-500/15 text-red-700 border-red-500/30';

const h2hBadgeClass = (status: HeadToHeadTiebreak['status']) => {
  if (status === 'won' || status === 'ahead_half') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  if (status === 'lost' || status === 'behind_half') return 'bg-red-50 text-red-700 border-red-200';
  if (status === 'tied' || status === 'tied_half') return 'bg-amber-50 text-amber-700 border-amber-200';
  return 'bg-slate-50 text-slate-500 border-slate-200';
};

export const StandingsTableRow: React.FC<StandingsTableRowProps> = ({
  row,
  totalRows,
  zones,
  mode,
  onInspectClub,
}) => {
  const zone = getZoneMeta(row.posicion, totalRows, zones);
  const rankDelta = mode !== 'general' ? row.originalRank - row.posicion : 0;

  return (
    <tr className={row.isMyTeam ? 'bg-emerald-50/85 font-semibold' : 'hover:bg-slate-50'}>
      <td className="py-2.5 px-3 font-mono tabular-nums">
        <div className="flex items-center gap-1.5">
          <span className={`w-1.5 h-5 rounded-full ${zone.bar}`} title={zone.label} />
          <span className={row.isMyTeam ? 'text-[#059669] font-bold' : 'text-slate-700'}>{row.posicion}º</span>
          {rankDelta !== 0 && (
            <span className={`text-[9.5px] font-bold ${rankDelta > 0 ? 'text-emerald-600' : 'text-red-500'}`}>
              {rankDelta > 0 ? `+${rankDelta}` : rankDelta}
            </span>
          )}
        </div>
      </td>
      <td className="py-2.5 px-3">
        <div className="flex items-center gap-1.5">
          {!row.isMyTeam && onInspectClub ? (
            <button
              type="button"
              onClick={() => onInspectClub(row.equipo)}
              className="group text-left font-medium text-slate-900 hover:text-[#059669] flex items-center gap-1 cursor-pointer"
              title="Abrir ficha de Scouting de este rival"
            >
              <span>{row.equipo}</span>
              <ArrowUpRight className="w-3 h-3 opacity-0 group-hover:opacity-100 text-[#059669] shrink-0" />
            </button>
          ) : (
            <span className={row.isMyTeam ? 'text-[#059669] font-bold' : 'text-slate-900'}>{row.equipo}</span>
          )}
          {row.isMyTeam && (
            <span className="text-[9.5px] font-semibold uppercase px-1.5 py-0.5 rounded bg-emerald-100 text-[#059669] shrink-0">Tú</span>
          )}
          {row.homeWinStreak >= 3 && (
            <span title={`${row.homeWinStreak} victorias seguidas en casa`} className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-700 text-[9.5px] font-semibold shrink-0">
              <Flame className="w-2.5 h-2.5" />
              {row.homeWinStreak}C
            </span>
          )}
        </div>
      </td>
      <td className="py-2.5 px-2 text-center font-mono tabular-nums font-bold text-[13px] text-[#059669]">{row.puntos}</td>
      <td className="py-2.5 px-2 text-center font-mono tabular-nums text-slate-600">{row.pj}</td>
      <td className="py-2.5 px-2 text-center font-mono tabular-nums text-slate-600">{row.pg}</td>
      <td className="py-2.5 px-2 text-center font-mono tabular-nums text-slate-600">{row.pe}</td>
      <td className="py-2.5 px-2 text-center font-mono tabular-nums text-slate-600">{row.pp}</td>
      <td className="py-2.5 px-2 text-center font-mono tabular-nums text-slate-600">{row.hasGoals ? row.gf : '—'}</td>
      <td className="py-2.5 px-2 text-center font-mono tabular-nums text-slate-600">{row.hasGoals ? row.gc : '—'}</td>
      <td className={`py-2.5 px-2 text-center font-mono tabular-nums ${!row.hasGoals ? 'text-slate-400' : row.dg > 0 ? 'text-[#059669]' : row.dg < 0 ? 'text-red-600' : 'text-slate-500'}`}>
        {!row.hasGoals ? '—' : row.dg > 0 ? `+${row.dg}` : row.dg}
      </td>
      <td className="py-2.5 px-2.5">
        {row.streak5.length > 0 ? (
          <div className="flex items-center justify-center gap-0.5">
            {row.streak5.map((ch, idx) => (
              <span key={idx} className={`w-4 h-4 rounded border text-[9px] font-mono font-bold flex items-center justify-center ${formPillClass(ch)}`}>
                {ch}
              </span>
            ))}
          </div>
        ) : (
          <span className="block text-center text-slate-400 font-mono">—</span>
        )}
      </td>
      {mode === 'general' && (
        <td className="py-2.5 px-2.5 text-center">
          <span title={row.h2h.tooltip} className={`inline-block px-2 py-0.5 rounded border text-[10px] font-medium whitespace-nowrap ${h2hBadgeClass(row.h2h.status)}`}>
            {row.h2h.shortLabel}
          </span>
        </td>
      )}
    </tr>
  );
};
