import React, { useMemo, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, RefreshCw, Swords } from 'lucide-react';
import { FedMatchDayItem, FedStandingRow } from '../../../types';
import { clubsMatch } from '../../../services/rfafConnectorService';
import { formatSpanishShortDate } from '../../../shared/utils/dateFormatters';
import { computeGroupMatchdayView } from '../services/competitionAnalyticsService';
import { StandingsZoneConfig } from '../services/leagueProjectionService';

interface GroupMatchdayPanelProps {
  standings: FedStandingRow[];
  groupMatches: FedMatchDayItem[];
  seasonPlan?: Record<string, any>;
  myClubName: string;
  zones: StandingsZoneConfig;
  teamId?: string;
  onInspectClub?: (clubName: string) => void;
  onTriggerSync?: () => void;
}

const badgeClass = (tone: 'emerald' | 'amber' | 'sky' | 'rose') =>
  tone === 'emerald'
    ? 'bg-emerald-50 border-emerald-200 text-[#059669]'
    : tone === 'amber'
    ? 'bg-amber-50 border-amber-200 text-amber-700'
    : tone === 'sky'
    ? 'bg-sky-50 border-sky-200 text-sky-700'
    : 'bg-rose-50 border-rose-200 text-rose-700';

export const GroupMatchdayPanel: React.FC<GroupMatchdayPanelProps> = ({
  standings,
  groupMatches,
  seasonPlan,
  myClubName,
  zones,
  teamId,
  onInspectClub,
  onTriggerSync,
}) => {
  const [selectedJornada, setSelectedJornada] = useState<number | undefined>(undefined);

  const view = useMemo(
    () =>
      computeGroupMatchdayView({
        standings,
        groupMatches,
        seasonPlan,
        myClubName,
        zones,
        selectedJornada,
        teamId,
      }),
    [standings, groupMatches, seasonPlan, myClubName, zones, selectedJornada, teamId],
  );

  const stepJornada = (delta: number) => {
    const idx = view.jornadas.indexOf(view.activeJornada);
    const nextIdx = Math.max(0, Math.min(view.jornadas.length - 1, idx + delta));
    setSelectedJornada(view.jornadas[nextIdx]);
  };

  const renderClub = (name: string, rank?: number, pts?: number, alignRight = false) => {
    const isMine = Boolean(myClubName && clubsMatch(name, myClubName));
    const inner = (
      <span className={`flex items-center gap-1.5 ${alignRight ? 'justify-end text-right' : 'text-left'}`}>
        {rank && <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-mono tabular-nums text-[10px] font-semibold">{rank}º</span>}
        <span className={isMine ? 'font-bold text-[#059669]' : 'font-semibold text-slate-900'}>{name}</span>
        {typeof pts === 'number' && <span className="text-[10.5px] font-mono tabular-nums text-slate-400">({pts})</span>}
      </span>
    );
    return !isMine && onInspectClub ? (
      <button type="button" onClick={() => onInspectClub(name)} className="hover:underline cursor-pointer" title="Abrir ficha de Scouting">{inner}</button>
    ) : (
      inner
    );
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
      <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-[#059669]" />
          <h3 className="text-[13.5px] font-semibold text-slate-900">Radar de la Jornada {view.activeJornada}</h3>
          {view.directDuelsCount > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-[11px] font-semibold flex items-center gap-1">
              <Swords className="w-3 h-3" />
              {view.directDuelsCount} {view.directDuelsCount === 1 ? 'duelo directo' : 'duelos directos'}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button type="button" onClick={() => stepJornada(-1)} disabled={view.activeJornada <= view.jornadas[0]} className="h-8 w-8 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center text-slate-600 disabled:opacity-40 cursor-pointer">
            <ChevronLeft className="w-4 h-4" />
          </button>
          <select value={view.activeJornada} onChange={e => setSelectedJornada(Number(e.target.value))} className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-[12px] font-semibold text-slate-800">
            {view.jornadas.map(j => <option key={j} value={j}>Jornada {j}</option>)}
          </select>
          <button type="button" onClick={() => stepJornada(1)} disabled={view.activeJornada >= view.jornadas[view.jornadas.length - 1]} className="h-8 w-8 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center text-slate-600 disabled:opacity-40 cursor-pointer">
            <ChevronRight className="w-4 h-4" />
          </button>
          {selectedJornada !== undefined && (
            <button type="button" onClick={() => setSelectedJornada(undefined)} className="h-8 px-2.5 rounded-lg border border-emerald-200 bg-emerald-50 text-[#059669] text-[11px] font-semibold cursor-pointer">
              Actual
            </button>
          )}
        </div>
      </div>

      {view.matches.length === 0 ? (
        <div className="p-8 text-center text-[13px] text-slate-500">No hay enfrentamientos registrados en esta jornada.</div>
      ) : (
        <div className="divide-y divide-slate-100">
          {view.matches.map((m, idx) => (
            <div key={`${m.local}_${m.visitante}_${idx}`} className={`px-4 py-3 flex flex-col md:flex-row md:items-center justify-between gap-2.5 ${m.isOurMatch ? 'bg-emerald-50/60' : 'hover:bg-slate-50'}`}>
              <div className="flex items-center gap-2 text-[11px] text-slate-500 md:w-36 shrink-0">
                <span className="font-mono tabular-nums font-medium">{formatSpanishShortDate(m.fecha)}</span>
                {m.hora && <span className="font-mono tabular-nums">· {m.hora}</span>}
              </div>
              <div className="flex-1 grid grid-cols-11 items-center gap-2 text-[12.5px]">
                <div className="col-span-5 flex justify-end">{renderClub(m.local, m.localRank, m.localPts, true)}</div>
                <div className="col-span-1 text-center">
                  {m.jugado && typeof m.golesLocal === 'number' && typeof m.golesVisitante === 'number' ? (
                    <span className="inline-flex px-2 py-0.5 rounded bg-slate-900 text-white font-mono tabular-nums font-bold text-[12px]">{m.golesLocal}-{m.golesVisitante}</span>
                  ) : (
                    <span className="text-[11px] font-semibold text-slate-400">vs</span>
                  )}
                </div>
                <div className="col-span-5">{renderClub(m.visitante, m.visitanteRank, m.visitantePts, false)}</div>
              </div>
              <div className="md:w-40 flex md:justify-end">
                {m.duelBadge && <span className={`px-2 py-0.5 rounded border text-[10.5px] font-semibold ${badgeClass(m.duelBadge.tone)}`}>{m.duelBadge.label}</span>}
              </div>
            </div>
          ))}
        </div>
      )}

      {view.isPartialGroupData && (
        <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-slate-600">
          <span>Actualmente solo están cargados tus partidos. Sincroniza en 1 clic para ver todos los cruces de tus rivales.</span>
          {onTriggerSync && (
            <button type="button" onClick={onTriggerSync} className="h-7 px-3 rounded-md bg-[#059669] hover:bg-emerald-700 text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer">
              <RefreshCw className="w-3 h-3" />
              <span>Cargar grupo completo</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
};
