import React from 'react';
import {
  AlertTriangle, Calendar, ClipboardEdit, Clock, ExternalLink, Play, Search, Users,
} from 'lucide-react';
import { formatSpanishShortDate } from '../../../shared/utils/dateFormatters';

interface MatchUpcomingHubCardProps {
  upcomingMatch: any;
  allUnplayed: any[];
  pastUnplayed: any[];
  futureUnplayed: any[];
  upcomingH2H: { played: number; wins: number; draws: number; losses: number } | null;
  officialSanctionsUrl: string;
  onSelectMatchKey: (key: string) => void;
  onOpenCallUp: () => void;
  onOpenManual: () => void;
  onOpenScouting: (rivalName: string) => void;
  onStartLive: () => void;
}

export const MatchUpcomingHubCard: React.FC<MatchUpcomingHubCardProps> = ({
  upcomingMatch,
  allUnplayed,
  pastUnplayed,
  futureUnplayed,
  upcomingH2H,
  officialSanctionsUrl,
  onSelectMatchKey,
  onOpenCallUp,
  onOpenManual,
  onOpenScouting,
  onStartLive,
}) => {
  if (!upcomingMatch) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center flex flex-col items-center justify-center shadow-xs">
        <div className="w-10 h-10 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-center mb-3">
          <Calendar className="w-4 h-4 text-slate-500" />
        </div>
        <h2 className="text-[15px] font-bold text-slate-900 mb-1">Sin partidos pendientes en el calendario</h2>
        <p className="text-slate-600 text-[12px] max-w-md">
          Programa tu próximo encuentro en el Planificador de Sesiones o inicia un partido rápido a continuación.
        </p>
      </div>
    );
  }

  const rivalName = upcomingMatch.opponent || upcomingMatch.matchDetails?.opponent || 'Rival';
  const isHome = upcomingMatch.location === 'home' || upcomingMatch.matchDetails?.isHome === true;
  const callUpCount = Array.isArray(upcomingMatch.calledUpPlayers) ? upcomingMatch.calledUpPlayers.length : 0;

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 overflow-hidden shadow-xs">
      {pastUnplayed.length > 0 && (
        <div className="mb-4 px-3.5 py-3 rounded-lg bg-amber-50 border border-amber-200 flex flex-col gap-2.5 overflow-hidden">
          <div className="flex items-start gap-2 text-[12px] text-amber-900 min-w-0">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span className="leading-snug min-w-0">
              Tienes <strong className="font-mono tabular-nums">{pastUnplayed.length}</strong>{' '}
              {pastUnplayed.length === 1
                ? 'partido jugado pendiente de registrar estadísticas:'
                : 'partidos jugados pendientes de registrar estadísticas:'}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2 w-full min-w-0">
            {pastUnplayed.map(pm => {
              const pmKey = pm.planKey || pm.date;
              const isCurrent = (upcomingMatch.planKey || upcomingMatch.date) === pmKey;
              const oppLabel = pm.opponent || pm.matchDetails?.opponent || 'Rival';
              return (
                <button
                  key={pmKey}
                  type="button"
                  onClick={() => onSelectMatchKey(pmKey)}
                  className={`min-h-[28px] max-w-full px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer transition-colors truncate ${
                    isCurrent
                      ? 'bg-amber-600 text-white font-semibold'
                      : 'bg-white hover:bg-amber-100 border border-amber-300 text-amber-900'
                  }`}
                  title={`${formatSpanishShortDate(pm.date, true)} · vs ${oppLabel}`}
                >
                  <span className="font-mono tabular-nums">{formatSpanishShortDate(pm.date)}</span> · vs {oppLabel}
                </button>
              );
            })}
            {futureUnplayed.length > 0 && upcomingMatch.isPast && (
              <button
                type="button"
                onClick={() => onSelectMatchKey(futureUnplayed[0].planKey || futureUnplayed[0].date)}
                className="min-h-[28px] max-w-full px-2.5 py-1 rounded bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 font-medium text-[11px] cursor-pointer transition-colors truncate"
              >
                Próxima jornada ({formatSpanishShortDate(futureUnplayed[0].date)})
              </button>
            )}
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-5 border-b border-slate-200">
        <div className="flex items-center gap-2">
          <span className={`w-2 h-2 rounded-full ${upcomingMatch.isPast ? 'bg-amber-500' : 'bg-[#059669]'}`} />
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
            {upcomingMatch.isPast ? 'Pendiente de Registrar Acta (Jornada Pasada)' : 'Próximo Compromiso Oficial'}
          </span>
        </div>
        {allUnplayed.length >= 1 && (
          <select
            aria-label="Seleccionar compromiso pendiente"
            className="w-full sm:w-auto max-w-full h-8 bg-slate-50 border border-slate-200 text-slate-900 rounded-md px-3 text-[12px] font-medium focus:outline-none focus:border-[#059669] cursor-pointer"
            value={upcomingMatch.planKey || upcomingMatch.date}
            onChange={e => onSelectMatchKey(e.target.value)}
          >
            {pastUnplayed.length > 0 && (
              <optgroup label="Pendientes de Registrar Acta (Jornadas Pasadas)">
                {pastUnplayed.map(m => (
                  <option key={m.planKey || m.date} value={m.planKey || m.date}>
                    {formatSpanishShortDate(m.date, true)} · vs {m.opponent || m.matchDetails?.opponent || 'Rival'}
                    {m.score || m.matchDetails?.score ? ` (${m.score || m.matchDetails?.score})` : ''}
                  </option>
                ))}
              </optgroup>
            )}
            {futureUnplayed.length > 0 && (
              <optgroup label="Próximas Jornadas">
                {futureUnplayed.map(m => (
                  <option key={m.planKey || m.date} value={m.planKey || m.date}>
                    {formatSpanishShortDate(m.date, true)} · vs {m.opponent || m.matchDetails?.opponent || 'Rival'}
                  </option>
                ))}
              </optgroup>
            )}
          </select>
        )}
      </div>

      <h2 className="text-[24px] sm:text-[30px] font-bold text-slate-900 tracking-tight mb-3">vs {rivalName}</h2>

      <div className="flex flex-wrap items-center gap-2 text-slate-600 text-[12px] mb-6">
        <span className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-50 rounded-md border border-slate-200 text-slate-900 font-medium">
          <Clock className="w-3.5 h-3.5 text-slate-500" /> {formatSpanishShortDate(upcomingMatch.date, true)}
        </span>
        <span className="px-2.5 py-1 bg-slate-50 rounded-md border border-slate-200">{isHome ? 'Local' : 'Visitante'}</span>
        <span className="px-2.5 py-1 bg-slate-50 rounded-md border border-slate-200">
          {upcomingMatch.matchDetails?.competition || 'Competición Oficial'}
        </span>
        {upcomingH2H && upcomingH2H.played > 0 && (
          <span className="px-2.5 py-1 bg-emerald-50 text-[#059669] border border-emerald-200 rounded-md font-mono tabular-nums text-[11px] font-semibold">
            H2H ({upcomingH2H.played} PJ): {upcomingH2H.wins}V · {upcomingH2H.draws}E · {upcomingH2H.losses}D
          </span>
        )}
        <a
          href={officialSanctionsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[11.5px] font-medium transition-colors"
          title="Abrir web oficial de competición y sanciones de la RFAF en nueva pestaña"
        >
          <span>Sanciones oficiales RFAF</span>
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:flex-row gap-2.5 pt-2">
        <button type="button" onClick={onOpenCallUp} className="w-full lg:w-auto h-9 flex items-center justify-center gap-2 bg-white text-slate-800 font-semibold px-4 rounded-md border border-slate-200 hover:bg-slate-50 transition-colors text-[12px] cursor-pointer">
          <Users className="w-3.5 h-3.5 text-slate-500" />
          Convocatoria
          {callUpCount > 0 && (
            <span className="ml-1 font-mono bg-emerald-50 border border-emerald-200 text-[#059669] text-[10px] font-bold px-1.5 py-0.5 rounded tabular-nums">
              {callUpCount}
            </span>
          )}
        </button>

        <button type="button" onClick={onOpenManual} className="w-full lg:w-auto h-9 flex items-center justify-center gap-2 bg-white text-slate-800 font-semibold px-4 rounded-md border border-slate-200 hover:bg-slate-50 transition-colors text-[12px] cursor-pointer">
          <ClipboardEdit className="w-3.5 h-3.5 text-slate-500" />
          Registrar Acta Manual
        </button>

        <button type="button" onClick={() => onOpenScouting(rivalName)} className="w-full lg:w-auto h-9 flex items-center justify-center gap-2 bg-white text-slate-800 font-semibold px-4 rounded-md border border-slate-200 hover:bg-slate-50 transition-colors text-[12px] cursor-pointer">
          <Search className="w-3.5 h-3.5 text-slate-500" />
          Informe Scouting Rival
        </button>

        <button type="button" onClick={onStartLive} className="w-full lg:w-auto h-9 flex items-center justify-center gap-2 bg-[#059669] hover:bg-[#047857] text-white font-semibold px-5 rounded-md transition-colors text-[13px] lg:ml-auto cursor-pointer shadow-xs">
          <Play className="w-3.5 h-3.5 fill-current" />
          Iniciar Partido en Directo
        </button>
      </div>
    </div>
  );
};
