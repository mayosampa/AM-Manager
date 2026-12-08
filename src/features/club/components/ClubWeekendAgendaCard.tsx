import React from 'react';
import { Calendar, CheckCircle2, Clock, Home, Plane } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import type { ClubAgendaMatchItem } from '../domain/clubAnalytics';

interface ClubWeekendAgendaCardProps {
  upcomingMatches10d: ClubAgendaMatchItem[];
  nextFallbackMatch: ClubAgendaMatchItem | null;
  onInspectTeam: (teamId: string) => void;
}

function formatMatchDate(iso: string): string {
  try {
    return format(parseISO(iso), 'EEE dd/MM', { locale: es }).replace('.', '');
  } catch {
    return iso;
  }
}

export const ClubWeekendAgendaCard: React.FC<ClubWeekendAgendaCardProps> = ({
  upcomingMatches10d,
  nextFallbackMatch,
  onInspectTeam,
}) => {
  const isFallbackMode = upcomingMatches10d.length === 0 && Boolean(nextFallbackMatch);
  const rows = isFallbackMode && nextFallbackMatch ? [nextFallbackMatch] : upcomingMatches10d;

  return (
    <section className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
      <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-[#059669]" />
          <h2 className="text-[13px] font-bold text-slate-900">
            {isFallbackMode
              ? 'Agenda del Club · Próximo partido programado'
              : `Agenda del Fin de Semana · Próximos 10 días (${rows.length})`}
          </h2>
        </div>
        <span className="text-[11px] font-mono text-slate-500 uppercase">
          Todas las categorías
        </span>
      </div>

      {rows.length === 0 ? (
        <div className="px-4 py-6 text-center text-[12.5px] text-slate-500">
          No hay partidos programados en los calendarios del club para los próximos días.
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {rows.map(match => (
            <button
              key={match.id}
              type="button"
              onClick={() => onInspectTeam(match.teamId)}
              className="w-full px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-left hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-24 shrink-0">
                  <div className="font-mono tabular-nums text-[12px] font-bold text-slate-900 capitalize">
                    {formatMatchDate(match.date)}
                  </div>
                  <div className="font-mono tabular-nums text-[10.5px] text-slate-500 flex items-center gap-1">
                    <Clock className="w-2.5 h-2.5" />
                    <span>{match.time || 'Hora s/d'}</span>
                  </div>
                </div>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[12.5px] font-bold text-slate-900 truncate">
                      {match.teamName}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-slate-600 font-mono text-[10px]">
                      {match.modality}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold border ${
                        match.condition === 'Local'
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                          : 'bg-sky-50 border-sky-200 text-sky-700'
                      }`}
                    >
                      {match.condition === 'Local' ? <Home className="w-2.5 h-2.5" /> : <Plane className="w-2.5 h-2.5" />}
                      {match.condition}
                    </span>
                  </div>
                  <div className="text-[12px] text-slate-600 truncate mt-0.5">
                    {match.condition === 'Local' ? 'vs' : '@'} <strong className="font-semibold text-slate-800">{match.opponent}</strong>
                    {match.competition ? <span className="text-slate-400"> · {match.competition}</span> : null}
                  </div>
                </div>
              </div>

              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border shrink-0 ${
                  match.hasClosedCallUp
                    ? 'bg-emerald-50 border-emerald-200 text-[#059669]'
                    : 'bg-amber-50 border-amber-200 text-amber-700'
                }`}
              >
                <CheckCircle2 className="w-3 h-3" />
                {match.hasClosedCallUp
                  ? `Convocatoria cerrada${match.calledUpCount > 0 ? ` (${match.calledUpCount})` : ''}`
                  : 'Pendiente'}
              </span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
};
