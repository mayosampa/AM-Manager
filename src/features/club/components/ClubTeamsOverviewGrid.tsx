import React from 'react';
import type { ClubTeamOverview } from '../domain/clubAnalytics';
import { ClubTeamSummaryCard } from './ClubTeamSummaryCard';

interface ClubTeamsOverviewGridProps {
  teams: ClubTeamOverview[];
  onInspectTeam: (team: ClubTeamOverview) => void;
}

export const ClubTeamsOverviewGrid: React.FC<ClubTeamsOverviewGridProps> = ({ teams, onInspectTeam }) => {
  if (teams.length === 0) {
    return (
      <div className="bg-white border border-dashed border-slate-300 rounded-xl p-8 text-center text-[13px] text-slate-500">
        No hay equipos vinculados todavía a este club. Cuando los entrenadores del club se unan o guarden equipos, aparecerán aquí en modo solo lectura.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {teams.map(team => (
        <ClubTeamSummaryCard key={team.id} team={team} onInspect={onInspectTeam} />
      ))}
    </div>
  );
};
