import type { DisciplineRulesConfig, MatchRecord, Player, PlayerDisciplineState } from '../../../types';

export type DisciplineStatus = 'normal' | 'apercibido' | 'sancionado';

export interface PlayerDisciplineSummary {
  playerId: string;
  cycleYellows: number;
  cycleLimit: number;
  countedYellowsFromMatches: number;
  countedRedsFromMatches: number;
  autoPendingSuspensions: number;
  manualPendingSuspensions: number;
  pendingSuspensionMatches: number;
  status: DisciplineStatus;
  reasonLabel: string;
  latestCountedMatchId?: string;
}

export const DEFAULT_DISCIPLINE_RULES: DisciplineRulesConfig = {
  enabled: true,
  yellowCycleLimit: 5,
  countedMatchTypes: ['Liga'],
};

const VALID_MATCH_TYPES = new Set<'Liga' | 'Copa' | 'Torneo'>(['Liga', 'Copa', 'Torneo']);

export function normalizeDisciplineRules(raw?: Partial<DisciplineRulesConfig> | null): DisciplineRulesConfig {
  const limitRaw = Number(raw?.yellowCycleLimit);
  const yellowCycleLimit = Number.isFinite(limitRaw) && limitRaw >= 2 && limitRaw <= 20 ? Math.floor(limitRaw) : 5;
  const rawTypes = Array.isArray(raw?.countedMatchTypes)
    ? raw!.countedMatchTypes.filter((t): t is 'Liga' | 'Copa' | 'Torneo' => VALID_MATCH_TYPES.has(t))
    : [];
  const countedMatchTypes: Array<'Liga' | 'Copa' | 'Torneo'> = rawTypes.length > 0 ? rawTypes : ['Liga'];
  return {
    enabled: raw?.enabled !== false,
    yellowCycleLimit,
    countedMatchTypes,
  };
}

function getPlayerMatchCards(match: MatchRecord, playerId: string): { yellows: number; reds: number } {
  let yellows = 0;
  let reds = 0;
  for (const ev of match.events || []) {
    if (String(ev.playerId || '') !== String(playerId)) continue;
    if (ev.type === 'yellow' || ev.type === 'yellow_card') yellows += 1;
    else if (ev.type === 'red' || ev.type === 'red_card') reds += 1;
  }
  return { yellows, reds };
}

function didPlayerParticipate(match: MatchRecord, playerId: string): boolean {
  const pid = String(playerId);
  if (match.playerMinutes && Number(match.playerMinutes[pid] || 0) > 0) return true;
  if ((match.squad || []).some(p => String(p?.id || '') === pid)) return true;
  if ((match.events || []).some(ev => String(ev.playerId || '') === pid || String(ev.playerInId || '') === pid)) {
    return true;
  }
  return false;
}

export function sortCountedMatches(matches: MatchRecord[], rules: DisciplineRulesConfig): MatchRecord[] {
  const allowed = new Set(rules.countedMatchTypes);
  return [...(matches || [])]
    .filter(m => {
      const mType = m.matchType || 'Liga';
      return mType !== 'Amistoso' && allowed.has(mType as 'Liga' | 'Copa' | 'Torneo');
    })
    .sort((a, b) => (a.date || '').localeCompare(b.date || ''));
}

/**
 * Calcula de forma puramente interna el estado disciplinario de un jugador a partir del
 * historial de partidos del equipo (`match_history`) y los ajustes manuales en `player.disciplineState`.
 */
export function calculatePlayerDiscipline(
  player: Player,
  matches: MatchRecord[],
  rawRules?: Partial<DisciplineRulesConfig> | null
): PlayerDisciplineSummary {
  const rules = normalizeDisciplineRules(rawRules);
  const state: PlayerDisciplineState = player.disciplineState || {};
  const initialYellows = Math.max(0, Math.floor(Number(state.initialCycleYellows || 0)));
  const manualPending =
    state.pendingSuspensionMatches !== undefined
      ? Math.max(0, Math.floor(Number(state.pendingSuspensionMatches || 0)))
      : player.isSuspended
      ? 1
      : 0;

  if (!rules.enabled) {
    const legacySuspended = manualPending > 0 || Boolean(player.isSuspended);
    return {
      playerId: player.id,
      cycleYellows: initialYellows % rules.yellowCycleLimit,
      cycleLimit: rules.yellowCycleLimit,
      countedYellowsFromMatches: 0,
      countedRedsFromMatches: 0,
      autoPendingSuspensions: 0,
      manualPendingSuspensions: manualPending,
      pendingSuspensionMatches: manualPending,
      status: legacySuspended ? 'sancionado' : 'normal',
      reasonLabel: legacySuspended ? state.suspensionNote || player.suspensionReason || 'Sanción manual' : '',
    };
  }

  const countedMatches = sortCountedMatches(matches, rules);
  const latestCountedMatchId = countedMatches.length > 0 ? countedMatches[countedMatches.length - 1].id : undefined;

  let startIndex = 0;
  if (state.lastClearedAtMatchId) {
    const clearedIdx = countedMatches.findIndex(m => m.id === state.lastClearedAtMatchId);
    if (clearedIdx >= 0) startIndex = clearedIdx + 1;
  }

  let cycleYellows = initialYellows % rules.yellowCycleLimit;
  let countedYellows = 0;
  let countedReds = 0;
  let autoPending = 0;

  for (let i = startIndex; i < countedMatches.length; i++) {
    const m = countedMatches[i];
    const participated = didPlayerParticipate(m, player.id);
    const { yellows, reds } = getPlayerMatchCards(m, player.id);

    // Si traía sanción pendiente automática de una jornada anterior y no jugó este partido, la cumple automáticamente
    if (autoPending > 0 && !participated && yellows === 0 && reds === 0) {
      autoPending = Math.max(0, autoPending - 1);
      continue;
    }

    countedYellows += yellows;
    countedReds += reds;

    if (reds > 0) {
      autoPending += 1;
    }

    if (yellows >= 2 && reds === 0) {
      // Doble amarilla en un mismo partido: expulsión sin sumar doble amarilla al ciclo activo
      autoPending += 1;
    } else if (yellows > 0) {
      for (let y = 0; y < yellows; y++) {
        cycleYellows += 1;
        if (cycleYellows >= rules.yellowCycleLimit) {
          cycleYellows = 0;
          autoPending += 1;
        }
      }
    }
  }

  const totalPending = autoPending + manualPending;
  const isWarning = rules.enabled && cycleYellows === rules.yellowCycleLimit - 1;
  const isSuspended = totalPending > 0 || Boolean(player.isSuspended);

  const status: DisciplineStatus = isSuspended ? 'sancionado' : isWarning ? 'apercibido' : 'normal';

  let reasonLabel = '';
  if (status === 'sancionado') {
    reasonLabel =
      state.suspensionNote ||
      player.suspensionReason ||
      (countedReds > 0
        ? 'Expulsión en partido registrado'
        : autoPending > 0
        ? `Ciclo de ${rules.yellowCycleLimit} amarillas completado`
        : 'Sanción pendiente de cumplimiento');
  } else if (status === 'apercibido') {
    reasonLabel = `A 1 amarilla de cumplir ciclo (${cycleYellows}/${rules.yellowCycleLimit})`;
  }

  return {
    playerId: player.id,
    cycleYellows,
    cycleLimit: rules.yellowCycleLimit,
    countedYellowsFromMatches: countedYellows,
    countedRedsFromMatches: countedReds,
    autoPendingSuspensions: autoPending,
    manualPendingSuspensions: manualPending,
    pendingSuspensionMatches: totalPending,
    status,
    reasonLabel,
    latestCountedMatchId,
  };
}

export function calculateTeamDiscipline(
  players: Player[],
  matches: MatchRecord[],
  rules?: Partial<DisciplineRulesConfig> | null
): Record<string, PlayerDisciplineSummary> {
  const map: Record<string, PlayerDisciplineSummary> = {};
  for (const p of players || []) {
    if (!p?.id) continue;
    map[p.id] = calculatePlayerDiscipline(p, matches, rules);
  }
  return map;
}

/**
 * Marca 1 partido de sanción cumplido: descuenta 1 partido pendiente, guarda el punto de corte
 * (`lastClearedAtMatchId`) en el último partido oficial para no recontar la sanción ya cumplida
 * y conserva las amarillas vivas del ciclo actual.
 */
export function buildMarkSuspensionServedPatch(
  player: Player,
  matches: MatchRecord[],
  rawRules?: Partial<DisciplineRulesConfig> | null
): Partial<Player> {
  const summary = calculatePlayerDiscipline(player, matches, rawRules);
  const remainingPending = Math.max(0, summary.pendingSuspensionMatches - 1);
  return {
    isSuspended: remainingPending > 0,
    suspensionReason: remainingPending > 0 ? player.suspensionReason : undefined,
    disciplineState: {
      ...(player.disciplineState || {}),
      initialCycleYellows: summary.cycleYellows,
      pendingSuspensionMatches: remainingPending,
      lastClearedAtMatchId: summary.latestCountedMatchId || player.disciplineState?.lastClearedAtMatchId,
      suspensionNote: remainingPending > 0 ? player.disciplineState?.suspensionNote : undefined,
    },
  };
}
