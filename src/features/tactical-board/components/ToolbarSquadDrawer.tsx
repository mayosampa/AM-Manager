import React, { useState } from 'react';
import { Plus, UserPlus } from 'lucide-react';
import type { Player } from '../../../types';
import { CUSTOM_PLAYER_COLORS } from './materialCatalog';

interface ToolbarSquadDrawerProps {
  players: Player[];
  onAddPlayer: (
    team: 'home' | 'away' | 'neutral',
    number?: string,
    playerId?: string,
    position?: { x: number; y: number },
    color?: string,
    name?: string
  ) => void;
  onAddFormation: (team: 'home' | 'away', formation: any) => void;
}

export const ToolbarSquadDrawer: React.FC<ToolbarSquadDrawerProps> = ({
  players,
  onAddPlayer,
  onAddFormation,
}) => {
  const [customNumber, setCustomNumber] = useState('10');
  const [customName, setCustomName] = useState('');
  const [customColor, setCustomColor] = useState('#EF4444');

  return (
    <div className="p-2.5 sm:p-3.5 grid grid-cols-1 lg:grid-cols-3 gap-2.5 sm:gap-3.5">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-1.5 p-2 bg-slate-50 border border-slate-200 rounded-lg">
          <span className="text-[10.5px] font-bold text-slate-700 uppercase">Ficha Rápida</span>
          <div className="flex items-center gap-1">
            <button type="button" onClick={() => onAddPlayer('home')} className="px-2 py-1 rounded bg-[#ef4444] text-white text-[10px] font-bold cursor-pointer">+ Local</button>
            <button type="button" onClick={() => onAddPlayer('away')} className="px-2 py-1 rounded bg-[#3b82f6] text-white text-[10px] font-bold cursor-pointer">+ Rival</button>
            <button type="button" onClick={() => onAddPlayer('neutral')} className="px-2 py-1 rounded bg-[#eab308] text-slate-900 text-[10px] font-bold cursor-pointer">+ Com.</button>
          </div>
        </div>

        <div className="p-2 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
          <span className="text-[10.5px] font-bold text-slate-900 uppercase flex items-center gap-1.5">
            <UserPlus className="w-3.5 h-3.5 text-[#059669]" />
            <span>Jugador Personalizado</span>
          </span>
          <div className="grid grid-cols-2 gap-1.5">
            <input type="text" maxLength={3} value={customNumber} onChange={e => setCustomNumber(e.target.value)} placeholder="Dorsal" className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-xs text-slate-900 text-center font-bold focus:outline-none focus:border-[#059669]" />
            <input type="text" value={customName} onChange={e => setCustomName(e.target.value)} placeholder="Nombre / Rol" className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#059669]" />
          </div>
          <div className="grid grid-cols-8 gap-1">
            {CUSTOM_PLAYER_COLORS.map(col => (
              <button
                key={col.color}
                type="button"
                onClick={() => setCustomColor(col.color)}
                className={`h-4.5 rounded border cursor-pointer ${customColor.toLowerCase() === col.color.toLowerCase() ? 'border-slate-900 ring-2 ring-[#059669]' : 'border-slate-300'}`}
                style={{ backgroundColor: col.color }}
                title={col.name}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => onAddPlayer('home', customNumber.trim() || '10', undefined, { x: 50, y: 50 }, customColor, customName.trim() || undefined)}
            className="w-full py-1.5 bg-[#059669] hover:bg-[#047857] text-white text-xs font-semibold rounded flex items-center justify-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> <span>Añadir al Campo</span>
          </button>
        </div>
      </div>

      <div className="p-2 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
        <span className="text-[10.5px] font-bold text-slate-600 uppercase block">Formaciones F11</span>
        <div className="grid grid-cols-2 gap-1.5">
          {(['home', 'away'] as const).map(side => (
            <div key={side} className="space-y-1">
              <span className={`text-[10px] font-bold block text-center ${side === 'home' ? 'text-[#ef4444]' : 'text-[#3b82f6]'}`}>{side === 'home' ? 'Local' : 'Visitante'}</span>
              <div className="grid grid-cols-3 gap-1">
                {(['4-4-2', '4-3-3', '3-5-2'] as const).map(f => (
                  <button key={`${side}-${f}`} type="button" onClick={() => onAddFormation(side, f)} className="py-1 bg-white border border-slate-200 rounded text-[10px] font-mono font-bold text-slate-700 cursor-pointer">{f}</button>
                ))}
              </div>
            </div>
          ))}
        </div>
        <span className="text-[10.5px] font-bold text-slate-600 uppercase block pt-1">Formaciones F7</span>
        <div className="grid grid-cols-2 gap-1.5">
          {(['home', 'away'] as const).map(side => (
            <div key={`f7-${side}`} className="grid grid-cols-2 gap-1">
              {(['1-2-3-1', '1-3-2-1', '1-3-1-2', '1-2-1-2-1'] as const).map(f => (
                <button key={`${side}-f7-${f}`} type="button" onClick={() => onAddFormation(side, f)} className="py-1 bg-white border border-slate-200 rounded text-[9.5px] font-mono font-bold text-slate-700 cursor-pointer">
                  {side === 'home' ? 'L' : 'V'} {f}
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="p-2 bg-slate-50 border border-slate-200 rounded-lg flex flex-col max-h-[180px] lg:max-h-[220px]">
        <span className="text-[10.5px] font-bold text-slate-600 uppercase mb-1.5 shrink-0">Plantilla ({players.length})</span>
        <div className="flex-1 overflow-y-auto [&::-webkit-scrollbar]:hidden space-y-1">
          {players.length === 0 ? (
            <p className="text-xs text-slate-400 py-3 text-center">Sin jugadores en plantilla.</p>
          ) : (
            players.map(player => {
              const color = player.color && player.color !== '#3b82f6' ? player.color : '#ef4444';
              return (
                <div
                  key={player.id}
                  onClick={() => onAddPlayer('home', String(player.number), player.id, undefined, color, player.name)}
                  className="flex items-center justify-between px-2 py-1 bg-white border border-slate-200 rounded-md hover:border-emerald-400 cursor-pointer"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-5 h-5 rounded-full flex items-center justify-center font-bold text-[10px] text-white shrink-0" style={{ backgroundColor: color }}>{player.number}</div>
                    <p className="text-xs text-slate-900 font-semibold truncate">{player.name}</p>
                  </div>
                  <Plus className="w-3 h-3 text-[#059669] shrink-0" />
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
