import React from 'react';
import { ChevronRight } from 'lucide-react';
import type { MatchRecord } from '../../../types';
import {
  IconAnalytics,
  IconMatchHistory,
  IconSettingsSliders,
  IconWhistleCards,
} from '../../../shared/ui/SectionIcons';
import type { HomeNavTarget } from './HomeKpiAndModules';

interface HomeMatchLogAndQuickLinksProps {
  recentMatches: MatchRecord[];
  activeTeamName?: string;
  onNavigate: (view: HomeNavTarget) => void;
}

const getComputedResult = (m: MatchRecord) => {
  if (m.matchResult) return m.matchResult;
  if (m.condition === 'Local') {
    if (m.score.home > m.score.away) return 'Victoria';
    if (m.score.home < m.score.away) return 'Derrota';
    return 'Empate';
  }
  if (m.condition === 'Visitante') {
    if (m.score.away > m.score.home) return 'Victoria';
    if (m.score.away < m.score.home) return 'Derrota';
    return 'Empate';
  }
  return undefined;
};

const getResultBadgeStyle = (result?: string) => {
  if (result === 'Victoria') return 'text-emerald-700 border-emerald-200 bg-emerald-50';
  if (result === 'Derrota') return 'text-red-700 border-red-200 bg-red-50';
  if (result === 'Empate') return 'text-slate-600 border-slate-200 bg-slate-100';
  return 'text-slate-500 border-slate-200 bg-slate-50';
};

const getResultDotColor = (result?: string) =>
  result === 'Victoria' ? 'bg-emerald-500' : result === 'Derrota' ? 'bg-red-500' : result === 'Empate' ? 'bg-slate-400' : 'bg-slate-300';

const getResultLetter = (result?: string) =>
  result === 'Victoria' ? 'V' : result === 'Derrota' ? 'D' : result === 'Empate' ? 'E' : '-';

export const HomeMatchLogAndQuickLinks: React.FC<HomeMatchLogAndQuickLinksProps> = ({
  recentMatches,
  activeTeamName,
  onNavigate,
}) => {
  return (
    <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <div className="lg:col-span-2 bg-[#0A0A0A] border border-[#1F1F1F] rounded-lg overflow-hidden flex flex-col">
        <div className="px-5 py-3.5 border-b border-[#1F1F1F] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <IconMatchHistory className="w-4 h-4 text-[#888888]" />
            <h2 className="text-[13px] font-medium text-[#EDEDED]">Registro de Partidos</h2>
          </div>
          <div className="flex items-center gap-3">
            {recentMatches.length > 0 && (
              <div className="hidden sm:flex items-center gap-1" title="Últimos resultados">
                {recentMatches.slice(0, 5).reverse().map((m, i) => {
                  const res = getComputedResult(m);
                  return (
                    <span key={i} className={`w-5 h-5 rounded text-[10px] font-mono font-semibold flex items-center justify-center border ${getResultBadgeStyle(res)}`}>
                      {getResultLetter(res)}
                    </span>
                  );
                })}
              </div>
            )}
            <button onClick={() => onNavigate('history')} className="text-[12px] font-medium text-[#888888] hover:text-[#EDEDED] transition-colors flex items-center gap-1 cursor-pointer">
              <span>Historial</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="divide-y divide-[#171717] flex-1 flex flex-col">
          {recentMatches.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-12 px-4 text-center">
              <IconMatchHistory className="w-8 h-8 text-[#333333] mb-2.5" />
              <p className="text-[13px] font-medium text-[#888888]">Sin partidos registrados</p>
              <p className="text-[12px] text-[#555555] mt-0.5">Las actas finalizadas en Día de Partido aparecerán aquí.</p>
            </div>
          ) : (
            recentMatches.map(match => {
              const res = getComputedResult(match);
              const isLocal = match.condition !== 'Visitante';
              const homeName = isLocal ? match.myTeamName || activeTeamName || 'Local' : match.opponent || 'Rival';
              const awayName = isLocal ? match.opponent || 'Rival' : match.myTeamName || activeTeamName || 'Visitante';

              return (
                <div key={match.id} onClick={() => onNavigate('history')} className="px-5 py-3.5 hover:bg-[#0F0F0F] transition-colors flex items-center justify-between gap-4 cursor-pointer">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className={`w-2 h-2 rounded-full shrink-0 ${getResultDotColor(res)}`} title={res} />
                    <span className="font-mono text-[12px] font-semibold px-2 py-0.5 rounded bg-[#131313] border border-[#252525] text-[#EDEDED] tabular-nums shrink-0">
                      {match.score.home} - {match.score.away}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[13px] font-medium text-[#EDEDED] truncate">
                        {homeName} <span className="text-[#555555]">vs</span> {awayName}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="hidden sm:inline-block text-[11px] px-1.5 py-0.5 rounded border border-[#222222] bg-[#111111] text-[#888888]">
                      {match.matchType || 'Liga'}
                    </span>
                    <span className="text-[11px] text-[#666666]">
                      {new Date(match.date).toLocaleDateString('es-ES', { day: '2-digit', month: 'short' })}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      <div className="bg-[#0A0A0A] border border-[#1F1F1F] rounded-lg overflow-hidden flex flex-col justify-between">
        <div>
          <div className="px-5 py-3.5 border-b border-[#1F1F1F]">
            <h2 className="text-[13px] font-medium text-[#EDEDED]">Control y Estadísticas</h2>
          </div>

          <div className="divide-y divide-[#171717]">
            {[
              { id: 'stats' as const, title: 'Rendimiento de Plantilla', desc: 'Minutos, goles, impacto / 90’ y exportación.', icon: IconAnalytics },
              { id: 'fines' as const, title: 'Régimen Interno', desc: 'Control disciplinario, multas y pagos.', icon: IconWhistleCards },
              { id: 'settings' as const, title: 'Configuración', desc: 'Escudo, equipo, métricas visibles y club.', icon: IconSettingsSliders },
            ].map(link => (
              <button key={link.id} onClick={() => onNavigate(link.id)} className="w-full px-5 py-4 hover:bg-[#0F0F0F] transition-colors flex items-center justify-between text-left group cursor-pointer">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-md bg-[#121212] border border-[#242424] flex items-center justify-center text-[#EDEDED]">
                    <link.icon className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-[13px] font-medium text-[#EDEDED]">{link.title}</p>
                    <p className="text-[12px] text-[#777777]">{link.desc}</p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#555555] group-hover:text-[#EDEDED] transition-colors" />
              </button>
            ))}
          </div>
        </div>

        <div className="p-4 border-t border-[#1F1F1F] bg-[#070707]">
          <button onClick={() => onNavigate('roster')} className="w-full h-8 rounded-md border border-[#262626] bg-[#111111] hover:bg-[#181818] text-[12px] font-medium text-[#EDEDED] transition-colors flex items-center justify-center gap-1.5 cursor-pointer">
            <span>Ver plantilla completa</span>
            <ChevronRight className="w-3.5 h-3.5 text-[#777777]" />
          </button>
        </div>
      </div>
    </section>
  );
};
