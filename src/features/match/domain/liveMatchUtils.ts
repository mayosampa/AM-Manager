import type { EventType, Player, TeamSideStats } from '../../../types';

export function getTeamStatKeyForEvent(type: EventType): keyof Omit<TeamSideStats, 'possession'> | null {
  switch (type) {
    case 'shot_on_target':
    case 'goal':
      return 'shotsOnTarget';
    case 'shot_off_target':
      return 'shotsOffTarget';
    case 'corner':
      return 'corners';
    case 'foul':
      return 'fouls';
    case 'offside':
      return 'offsides';
    case 'yellow':
    case 'yellow_card':
      return 'yellowCards';
    case 'red':
    case 'red_card':
      return 'redCards';
    default:
      return null;
  }
}

export function getEventActionTitle(type: EventType): string {
  switch (type) {
    case 'shot_on_target':
      return 'Tiro a Puerta';
    case 'shot_off_target':
      return 'Tiro Fuera';
    case 'corner':
      return 'Córner';
    case 'foul':
      return 'Falta';
    case 'offside':
      return 'Fuera de Juego';
    case 'yellow_card':
    case 'yellow':
      return 'Tarjeta Amarilla';
    case 'red_card':
    case 'red':
      return 'Tarjeta Roja';
    default:
      return 'Acción';
  }
}

export function formatMatchClock(totalSeconds: number): string {
  const safeSec = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const m = Math.floor(safeSec / 60);
  const s = safeSec % 60;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

export function getShortPlayerName(player: Player | undefined | null): string {
  const raw = typeof player?.name === 'string' && player.name.trim() ? player.name.trim() : 'Jugador';
  return raw.split(' ')[0];
}
