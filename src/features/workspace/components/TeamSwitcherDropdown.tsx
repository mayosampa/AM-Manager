import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import type { Team } from '../../../types';
import { sanitizeImageSrc } from '../../../shared/utils/urlSanitizer';

interface TeamSwitcherDropdownProps {
  teams: Team[];
  activeTeam: Team | undefined;
  activeTeamId: string;
  teamCrestUrl?: string;
  onSelectTeam: (teamId: string) => void;
}

function TeamCrest({ name, crestUrl }: { name: string; crestUrl?: string }) {
  const safeSrc = sanitizeImageSrc(crestUrl);
  return (
    <div className="w-5 h-5 rounded bg-white border border-slate-200 flex items-center justify-center shrink-0 overflow-hidden">
      {safeSrc ? (
        <img src={safeSrc} alt={name} className="w-4 h-4 object-contain" />
      ) : (
        <span className="text-[9px] font-mono font-bold text-[#059669]">
          {(name || 'EQ').slice(0, 2).toUpperCase()}
        </span>
      )}
    </div>
  );
}

export const TeamSwitcherDropdown: React.FC<TeamSwitcherDropdownProps> = ({
  teams,
  activeTeam,
  activeTeamId,
  teamCrestUrl,
  onSelectTeam,
}) => {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    window.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      window.removeEventListener('keydown', onEsc);
    };
  }, [open]);

  if (!activeTeam) return null;

  const canSwitch = teams.length > 1;
  const activeCrest = activeTeam.crestUrl || teamCrestUrl;

  if (!canSwitch) {
    return (
      <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-md px-2.5 h-8 min-w-0 max-w-[160px] sm:max-w-[230px]">
        <TeamCrest name={activeTeam.name} crestUrl={activeCrest} />
        <span className="text-slate-900 text-[13px] font-semibold truncate">{activeTeam.name}</span>
      </div>
    );
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen(prev => !prev)}
        aria-expanded={open}
        aria-label="Seleccionar equipo activo"
        className="flex items-center gap-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md px-2.5 h-8 transition-colors cursor-pointer min-w-0 max-w-[170px] sm:max-w-[240px]"
      >
        <TeamCrest name={activeTeam.name} crestUrl={activeCrest} />
        <span className="text-slate-900 text-[13px] font-semibold truncate">{activeTeam.name}</span>
        <ChevronDown className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute left-0 mt-1.5 w-64 bg-white border border-slate-200 rounded-xl shadow-lg py-1.5 z-50">
          <div className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Mis equipos ({teams.length})
          </div>
          {teams.map(team => {
            const isSelected = team.id === activeTeamId;
            return (
              <button
                key={team.id}
                type="button"
                onClick={() => {
                  onSelectTeam(team.id);
                  setOpen(false);
                }}
                className={`w-full px-3 py-2 flex items-center justify-between gap-2 text-left text-[12.5px] transition-colors cursor-pointer ${
                  isSelected ? 'bg-emerald-50 text-emerald-900 font-semibold' : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <TeamCrest name={team.name} crestUrl={team.id === activeTeamId ? activeCrest : team.crestUrl} />
                  <span className="truncate">{team.name}</span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-slate-500 text-[10px] font-mono font-semibold">
                    {team.modality}
                  </span>
                  {isSelected && <Check className="w-3.5 h-3.5 text-[#059669]" />}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
