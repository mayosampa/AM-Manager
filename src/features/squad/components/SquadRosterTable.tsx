import React from 'react';
import { Edit2 } from 'lucide-react';
import type { Player } from '../../../types';
import { getAvailabilityInfo } from '../domain/availability';
import type { PlayerDisciplineSummary } from '../../discipline/domain/disciplineCalculator';

interface SquadRosterTableProps {
  players: Player[];
  selectedPlayerId?: string;
  teamStats: any[];
  disciplineMap: Record<string, PlayerDisciplineSummary>;
  onSelectPlayer: (id: string) => void;
  onEditPlayer: (player: Player) => void;
}

function AvailabilityIndicator({
  player,
  discipline,
}: {
  player: Player;
  discipline?: PlayerDisciplineSummary;
}) {
  const info = getAvailabilityInfo(player);
  const effectiveSuspended = info.state === 'suspended' || (player.isActive !== false && discipline?.status === 'sancionado');

  const dotClass = effectiveSuspended
    ? 'bg-rose-500'
    : info.state === 'available'
    ? 'bg-emerald-500'
    : info.state === 'injured'
    ? 'bg-amber-500'
    : 'bg-slate-400';

  const label = effectiveSuspended ? 'Sanc.' : info.shortLabel;
  const badgeStyle = effectiveSuspended
    ? 'bg-rose-50 border-rose-200 text-rose-700'
    : info.state === 'available'
    ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
    : info.state === 'injured'
    ? 'bg-amber-50 border-amber-200 text-amber-800'
    : 'bg-slate-100 border-slate-200 text-slate-600';

  return (
    <span
      title={effectiveSuspended ? discipline?.reasonLabel || 'Sancionado' : info.label}
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded border font-mono text-[10px] font-semibold shrink-0 uppercase ${badgeStyle}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${dotClass}`} />
      {label}
    </span>
  );
}

export const SquadRosterTable: React.FC<SquadRosterTableProps> = ({
  players,
  selectedPlayerId,
  teamStats,
  disciplineMap,
  onSelectPlayer,
  onEditPlayer,
}) => {
  return (
    <div className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-xs">
      <div className="hidden sm:grid grid-cols-12 gap-3 px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase tracking-[0.05em]">
        <div className="col-span-5">Jugador</div>
        <div className="col-span-2">Demarcación</div>
        <div className="col-span-2">Valoración</div>
        <div className="col-span-3 text-right">Minutos / Estado</div>
      </div>

      <div className="divide-y divide-slate-100">
        {players.map(player => {
          const pStats = teamStats.find(s => String(s.playerId) === String(player.id));
          const isSelected = selectedPlayerId === player.id;
          const rating = pStats?.averageRating || 0;
          const hasRating = rating > 0;
          const disc = disciplineMap[player.id];

          return (
            <div
              key={player.id}
              onClick={() => onSelectPlayer(player.id)}
              onDoubleClick={() => onEditPlayer(player)}
              title="Doble clic para editar"
              className={`grid grid-cols-1 sm:grid-cols-12 gap-3 px-4 py-2.5 items-center cursor-pointer transition-colors ${
                isSelected ? 'bg-emerald-50/70' : 'hover:bg-slate-50'
              } ${player.isActive === false ? 'opacity-50' : ''}`}
            >
              <div className="col-span-1 sm:col-span-5 flex items-center gap-3 min-w-0">
                <div className="relative shrink-0">
                  {player.photoUrl || player.avatar ? (
                    <div className="w-8 h-8 rounded-full overflow-hidden border border-slate-300 bg-slate-100">
                      <img src={player.photoUrl || player.avatar} alt={player.name} className="w-full h-full object-cover" />
                    </div>
                  ) : (
                    <span
                      className={`w-8 h-8 rounded-full font-mono text-[12px] font-bold flex items-center justify-center border ${
                        isSelected
                          ? 'bg-[#059669] text-white border-[#059669]'
                          : 'bg-slate-100 text-slate-700 border-slate-200'
                      }`}
                    >
                      {player.number}
                    </span>
                  )}
                  {(player.photoUrl || player.avatar) && (
                    <span className="absolute -bottom-1 -right-1 px-1 min-w-[16px] h-4 rounded-full bg-white border border-slate-300 font-mono text-[9px] font-bold text-slate-800 flex items-center justify-center">
                      {player.number}
                    </span>
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <h4 className="font-semibold text-slate-900 text-[13px] truncate">{player.name}</h4>
                    {disc?.status === 'apercibido' && (
                      <span className="px-1.5 py-0.5 rounded bg-amber-100 border border-amber-300 text-amber-900 font-mono text-[9.5px] font-bold shrink-0">
                        {disc.cycleYellows}/{disc.cycleLimit} Apercibido
                      </span>
                    )}
                    {disc?.status !== 'apercibido' && disc && disc.cycleYellows > 0 && (
                      <span className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-slate-600 font-mono text-[9.5px] shrink-0">
                        {disc.cycleYellows}/{disc.cycleLimit} 🟨
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 sm:hidden">{player.position}</p>
                </div>
              </div>

              <div className="hidden sm:block col-span-2 font-mono text-[12px] text-slate-600">{player.position}</div>

              <div className="col-span-1 sm:col-span-2 flex items-center">
                <span
                  className={`font-mono tabular-nums px-2 py-0.5 rounded text-[11px] font-semibold border ${
                    hasRating
                      ? rating >= 7
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : rating >= 5
                        ? 'bg-amber-50 text-amber-700 border-amber-200'
                        : 'bg-rose-50 text-rose-700 border-rose-200'
                      : 'bg-slate-50 text-slate-400 border-slate-200'
                  }`}
                >
                  {hasRating ? `${rating.toFixed(1)}` : '—'}
                </span>
              </div>

              <div className="col-span-1 sm:col-span-3 flex items-center justify-between sm:justify-end gap-2">
                <span className="font-mono tabular-nums text-[12px] text-slate-600">{pStats?.minutesPlayed || 0}&apos;</span>
                <AvailabilityIndicator player={player} discipline={disc} />
                <button
                  type="button"
                  onClick={e => {
                    e.stopPropagation();
                    onEditPlayer(player);
                  }}
                  className="p-1.5 rounded-md text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition-colors shrink-0 cursor-pointer"
                  title="Editar jugador"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
        {players.length === 0 && (
          <div className="text-center py-10 text-[13px] text-slate-500">
            No se encontraron jugadores en este filtro.
          </div>
        )}
      </div>
    </div>
  );
};
