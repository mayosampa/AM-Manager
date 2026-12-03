import React from 'react';
import { FedStandingRow } from '../../../types';
import { clubsMatch } from '../../../services/rfafConnectorService';
import {
  DEFAULT_STANDINGS_ZONES,
  getZoneMeta,
  StandingsZoneConfig,
} from '../services/leagueProjectionService';

export { getZoneMeta };

interface StandingsTableCardProps {
  standings: FedStandingRow[];
  myClubName: string;
  zones?: StandingsZoneConfig;
}

export const StandingsTableCard: React.FC<StandingsTableCardProps> = ({
  standings,
  myClubName,
  zones = DEFAULT_STANDINGS_ZONES,
}) => {
  return (
    <div className="bg-[#0A0A0A] border border-zinc-800 rounded-lg overflow-hidden shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[580px] text-left border-collapse text-[12px] tabular-nums">
          <thead>
            <tr className="bg-[#111111] border-b border-[#1F1F1F] text-[10px] font-semibold uppercase tracking-wide text-[#737373]">
              <th className="py-2.5 px-3">Pos</th>
              <th className="py-2.5 px-3">Equipo</th>
              <th className="py-2.5 px-2.5 text-center">PTS</th>
              <th className="py-2.5 px-2 text-center">PJ</th>
              <th className="py-2.5 px-2 text-center">V</th>
              <th className="py-2.5 px-2 text-center">E</th>
              <th className="py-2.5 px-2 text-center">D</th>
              <th className="py-2.5 px-2 text-center">GF</th>
              <th className="py-2.5 px-2 text-center">GC</th>
              <th className="py-2.5 px-2.5 text-center">DG</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#161616]">
            {standings.map(row => {
              const isMine = clubsMatch(row.equipo, myClubName);
              const zone = getZoneMeta(row.posicion, standings.length, zones);
              const dg = row.gf - row.gc;
              return (
                <tr key={`${row.posicion}_${row.equipo}`} className={isMine ? 'bg-emerald-500/15 font-semibold' : 'hover:bg-[#0E0E0E]'}>
                  <td className="py-2.5 px-3 font-mono tabular-nums">
                    <div className="flex items-center gap-2">
                      <span className={`w-1 h-5 rounded-full ${zone.bar}`} title={zone.label} />
                      <span className={isMine ? 'text-emerald-300 font-bold' : 'text-[#A1A1AA]'}>{row.posicion}º</span>
                    </div>
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="flex items-center gap-2">
                      <span className={isMine ? 'text-emerald-300 font-bold' : 'text-[#EDEDED]'}>{row.equipo}</span>
                      {isMine && (
                        <span className="text-[9px] font-semibold uppercase px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 shrink-0">
                          Nuestro Equipo
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-2.5 px-2.5 text-center font-mono tabular-nums font-bold text-[13px] text-emerald-400">{row.puntos}</td>
                  <td className="py-2.5 px-2 text-center font-mono tabular-nums text-[#A1A1AA]">{row.pj}</td>
                  <td className="py-2.5 px-2 text-center font-mono tabular-nums text-[#A1A1AA]">{row.pg}</td>
                  <td className="py-2.5 px-2 text-center font-mono tabular-nums text-[#A1A1AA]">{row.pe}</td>
                  <td className="py-2.5 px-2 text-center font-mono tabular-nums text-[#A1A1AA]">{row.pp}</td>
                  <td className="py-2.5 px-2 text-center font-mono tabular-nums text-[#A1A1AA]">{row.gf}</td>
                  <td className="py-2.5 px-2 text-center font-mono tabular-nums text-[#A1A1AA]">{row.gc}</td>
                  <td className={`py-2.5 px-2.5 text-center font-mono tabular-nums ${dg > 0 ? 'text-emerald-400' : dg < 0 ? 'text-red-400' : 'text-[#737373]'}`}>
                    {dg > 0 ? `+${dg}` : dg}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
