import { MatchRecord, MatchTeamStats, Player, EventType, MatchEvent, StatMetricsConfig, DEFAULT_STAT_METRICS } from '../types';
import { readLocalStatMetrics } from '../context/TeamContext';
import {
  drawPdfContinuationHeader,
  drawPdfFooter,
  drawPdfHeader,
  drawPdfKpiStrip,
  drawPdfStatusPill,
  drawSectionBanner,
  hideCellTextForPill,
  preparePdfHeaderAssets,
  sanitizePdfText,
  type PdfKpiItem,
} from './pdfHeaderHelper';
import {
  PDF_COLORS,
  PDF_FOOTER_SPACE,
  PDF_MARGIN_X,
  getCompactTableStyles,
  pruneEmptyColumns,
  sanitizePdfRow,
  sanitizePdfRows,
  type PdfPillTone,
  type PrunableColumnDef,
} from './pdfTheme';

export interface SingleMatchPlayerStat {
  isStarter: boolean;
  minutes: number;
  goals: number;
  assists: number;
  shotsOnTarget: number;
  shotsOffTarget: number;
  corners: number;
  fouls: number;
  offsides: number;
  yellow: number;
  red: number;
}

/** Computes per-match stats for each player directly from the match events and persisted playerMinutes */
export function computeSingleMatchStats(match: MatchRecord): {
  allPlayers: Player[];
  statsMap: Record<string, SingleMatchPlayerStat>;
} {
  const rawPlayers = [...(match.squad || []), ...(match.bench || [])].filter(Boolean);
  const seen = new Set<string>();
  const uniquePlayers: Player[] = [];
  for (const p of rawPlayers) {
    if (!seen.has(p.id)) {
      seen.add(p.id);
      uniquePlayers.push(p);
    }
  }

  const squadIds = new Set((match.squad || []).filter(Boolean).map(p => p.id));
  const sortedSubs = (match.events || [])
    .filter(ev => ev.type === 'sub')
    .slice()
    .sort((a, b) => (a.time || 0) - (b.time || 0));

  const firstSubRole = new Map<string, 'out' | 'in'>();
  sortedSubs.forEach(sub => {
    if (sub.playerId && !firstSubRole.has(sub.playerId)) {
      firstSubRole.set(sub.playerId, 'out');
    }
    if (sub.playerInId && !firstSubRole.has(sub.playerInId)) {
      firstSubRole.set(sub.playerInId, 'in');
    }
  });

  const statsMap: Record<string, SingleMatchPlayerStat> = {};
  const durationMin = Math.round((match.duration || 90 * 60) / 60);

  uniquePlayers.forEach(p => {
    const subRole = firstSubRole.get(p.id);
    const isStarter = subRole === 'out' ? true : subRole === 'in' ? false : squadIds.has(p.id);

    statsMap[p.id] = {
      isStarter,
      minutes: isStarter ? durationMin : 0,
      goals: 0,
      assists: 0,
      shotsOnTarget: 0,
      shotsOffTarget: 0,
      corners: 0,
      fouls: 0,
      offsides: 0,
      yellow: 0,
      red: 0,
    };
  });

  if (match.playerMinutes && Object.keys(match.playerMinutes).length > 0) {
    Object.keys(statsMap).forEach(pid => {
      statsMap[pid].minutes = 0;
    });
    Object.entries(match.playerMinutes).forEach(([pid, mins]) => {
      if (statsMap[pid]) statsMap[pid].minutes = Number(mins) || 0;
    });
  } else {
    const enteredAtMap: Record<string, number> = {};
    uniquePlayers.forEach(p => {
      if (statsMap[p.id]?.isStarter) enteredAtMap[p.id] = 0;
    });

    sortedSubs.forEach(ev => {
      const subMin = Math.round((ev.time || 0) / 60);
      if (ev.playerId && statsMap[ev.playerId]) {
        const enteredAt = enteredAtMap[ev.playerId] ?? 0;
        statsMap[ev.playerId].minutes = Math.max(0, subMin - enteredAt);
      }
      if (ev.playerInId && statsMap[ev.playerInId]) {
        enteredAtMap[ev.playerInId] = subMin;
        statsMap[ev.playerInId].minutes = Math.max(0, durationMin - subMin);
      }
    });
  }

  (match.events || []).forEach(ev => {
    if (ev.type === 'own_goal' || ev.isOwnGoal) {
      // Own goals never add to an individual player's goals in favor
      return;
    }
    if (ev.type === 'goal' && ev.playerId && ev.playerId !== 'rival' && statsMap[ev.playerId]) {
      statsMap[ev.playerId].goals += 1;
      statsMap[ev.playerId].shotsOnTarget += 1;
    }
    if (ev.type === 'goal' && ev.assistId && statsMap[ev.assistId]) {
      statsMap[ev.assistId].assists += 1;
    }
    if (ev.type === 'assist' && ev.playerId && statsMap[ev.playerId]) {
      statsMap[ev.playerId].assists += 1;
    }
    if (ev.type === 'shot_on_target' && ev.playerId && statsMap[ev.playerId]) {
      statsMap[ev.playerId].shotsOnTarget += 1;
    }
    if (ev.type === 'shot_off_target' && ev.playerId && statsMap[ev.playerId]) {
      statsMap[ev.playerId].shotsOffTarget += 1;
    }
    if (ev.type === 'corner' && ev.playerId && statsMap[ev.playerId]) {
      statsMap[ev.playerId].corners += 1;
    }
    if (ev.type === 'foul' && ev.playerId && statsMap[ev.playerId]) {
      statsMap[ev.playerId].fouls += 1;
    }
    if (ev.type === 'offside' && ev.playerId && statsMap[ev.playerId]) {
      statsMap[ev.playerId].offsides += 1;
    }
    if ((ev.type === 'yellow' || ev.type === 'yellow_card') && ev.playerId && statsMap[ev.playerId]) {
      statsMap[ev.playerId].yellow += 1;
    }
    if ((ev.type === 'red' || ev.type === 'red_card') && ev.playerId && statsMap[ev.playerId]) {
      statsMap[ev.playerId].red += 1;
    }
  });

  const allPlayers = [...uniquePlayers].sort((a, b) => {
    const sa = statsMap[a.id];
    const sb = statsMap[b.id];
    if (sa.isStarter !== sb.isStarter) return sa.isStarter ? -1 : 1;
    if ((sa.minutes > 0) !== (sb.minutes > 0)) return sa.minutes > 0 ? -1 : 1;
    return (Number(a.number) || 0) - (Number(b.number) || 0);
  });

  return { allPlayers, statsMap };
}

/**
 * Computes the effective team stats for a match by reconciling `match.teamStats`
 * with the sum of individual/collective events and the match scoreboard.
 */
export function getEffectiveTeamStats(match: MatchRecord): MatchTeamStats {
  const { statsMap } = computeSingleMatchStats(match);
  const playerTotals = Object.values(statsMap).reduce(
    (acc, s) => {
      acc.shotsOnTarget += s.shotsOnTarget;
      acc.shotsOffTarget += s.shotsOffTarget;
      acc.corners += s.corners;
      acc.fouls += s.fouls;
      acc.offsides += s.offsides;
      acc.yellowCards += s.yellow;
      acc.redCards += s.red;
      return acc;
    },
    {
      shotsOnTarget: 0,
      shotsOffTarget: 0,
      corners: 0,
      fouls: 0,
      offsides: 0,
      yellowCards: 0,
      redCards: 0,
    }
  );

  let eventMyCorners = 0;
  let eventRvCorners = 0;
  let eventMyOffsides = 0;
  let eventRvOffsides = 0;
  (match.events || []).forEach(ev => {
    if (ev.type === 'corner') {
      if (ev.playerId === 'rival') eventRvCorners++;
      else eventMyCorners++;
    } else if (ev.type === 'offside') {
      if (ev.playerId === 'rival') eventRvOffsides++;
      else eventMyOffsides++;
    }
  });

  const isLocal = match.condition !== 'Visitante';
  const myGoals = isLocal ? (match.score?.home || 0) : (match.score?.away || 0);
  const rvGoals = isLocal ? (match.score?.away || 0) : (match.score?.home || 0);

  const rawMy = match.teamStats?.myTeam;
  const rawRv = match.teamStats?.rival;
  const myPoss = rawMy?.possession ?? 50;
  const rvPoss = rawRv?.possession ?? 100 - myPoss;

  return {
    myTeam: {
      shotsOnTarget: Math.max(rawMy?.shotsOnTarget || 0, playerTotals.shotsOnTarget, myGoals),
      shotsOffTarget: Math.max(rawMy?.shotsOffTarget || 0, playerTotals.shotsOffTarget),
      corners: Math.max(rawMy?.corners || 0, playerTotals.corners, eventMyCorners),
      fouls: Math.max(rawMy?.fouls || 0, playerTotals.fouls),
      offsides: Math.max(rawMy?.offsides || 0, playerTotals.offsides, eventMyOffsides),
      yellowCards: Math.max(rawMy?.yellowCards || 0, playerTotals.yellowCards),
      redCards: Math.max(rawMy?.redCards || 0, playerTotals.redCards),
      possession: myPoss,
    },
    rival: {
      shotsOnTarget: Math.max(rawRv?.shotsOnTarget || 0, rvGoals),
      shotsOffTarget: rawRv?.shotsOffTarget || 0,
      corners: Math.max(rawRv?.corners || 0, eventRvCorners),
      fouls: rawRv?.fouls || 0,
      offsides: Math.max(rawRv?.offsides || 0, eventRvOffsides),
      yellowCards: rawRv?.yellowCards || 0,
      redCards: rawRv?.redCards || 0,
      possession: rvPoss,
    },
  };
}

function getEventTypeLabel(type: EventType, playerId?: string, ev?: MatchEvent): string {
  if (type === 'own_goal' || ev?.isOwnGoal) {
    return ev?.ownGoalSide === 'favor' ? '⚽ Gol (P.P.) a Favor' : '⚽ Gol (P.P.) en Contra';
  }
  const isRival = playerId === 'rival';
  switch (type) {
    case 'goal':
      return isRival ? 'Gol en Contra (Rival)' : 'Gol a Favor';
    case 'assist':
      return 'Asistencia';
    case 'shot_on_target':
      return isRival ? 'Tiro a Puerta (Rival)' : 'Tiro a Puerta';
    case 'shot_off_target':
      return isRival ? 'Tiro Fuera (Rival)' : 'Tiro Fuera';
    case 'corner':
      return isRival ? 'Córner (Rival)' : 'Córner';
    case 'foul':
      return isRival ? 'Falta (Rival)' : 'Falta';
    case 'offside':
      return isRival ? 'Fuera de Juego (Rival)' : 'Fuera de Juego';
    case 'yellow':
    case 'yellow_card':
      return isRival ? 'Tarjeta Amarilla (Rival)' : 'Tarjeta Amarilla';
    case 'red':
    case 'red_card':
      return isRival ? 'Tarjeta Roja (Rival)' : 'Tarjeta Roja';
    case 'sub':
      return 'Sustitución';
    case 'period_end':
      return 'Fin de Parte';
    case 'note':
      return 'Nota Rápida';
    default:
      return String(type);
  }
}

const formatEventTime = (totalSeconds: number) => {
  const m = Math.floor((totalSeconds || 0) / 60);
  const s = (totalSeconds || 0) % 60;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
};

const sanitizeFilename = (str: string) =>
  (str || 'partido')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_-]/g, '_');

export async function exportSingleMatchToExcel(
  match: MatchRecord,
  rosterPlayers: Player[] = [],
  defaultTeamName = 'Nuestro Equipo',
  metricsConfig?: StatMetricsConfig
): Promise<void> {
  const XLSX = await import('xlsx');
  const metrics: StatMetricsConfig = metricsConfig || readLocalStatMetrics(match.teamId) || DEFAULT_STAT_METRICS;
  const myTeamLabel = match.myTeamName || defaultTeamName;
  const rivalLabel = match.opponent || 'Rival';
  const dateStr = match.date ? new Date(match.date).toLocaleDateString('es-ES') : '';
  const dateKey = match.date ? String(match.date).split('T')[0] : 'fecha';

  const effectiveTeamStats = getEffectiveTeamStats(match);
  const myStats = effectiveTeamStats.myTeam;
  const rvStats = effectiveTeamStats.rival;

  const myPoss = myStats.possession ?? 50;
  const rvPoss = rvStats.possession ?? 100 - myPoss;
  const myTotalShots = (myStats.shotsOnTarget || 0) + (myStats.shotsOffTarget || 0);
  const rvTotalShots = (rvStats.shotsOnTarget || 0) + (rvStats.shotsOffTarget || 0);

  const isLocal = match.condition !== 'Visitante';
  const myGoals = isLocal ? match.score.home : match.score.away;
  const rvGoals = isLocal ? match.score.away : match.score.home;

  const teamSummaryRows: Record<string, string | number>[] = [
    { Métrica: 'Fecha', [myTeamLabel]: dateStr, [rivalLabel]: match.matchType || 'Liga' },
    { Métrica: 'Condición', [myTeamLabel]: isLocal ? 'Local' : 'Visitante', [rivalLabel]: isLocal ? 'Visitante' : 'Local' },
    { Métrica: 'Resultado', [myTeamLabel]: match.matchResult || '', [rivalLabel]: `${Math.round((match.duration || 0) / 60)} min` },
    { Métrica: 'Goles', [myTeamLabel]: myGoals, [rivalLabel]: rvGoals },
    { Métrica: 'Posesión (%)', [myTeamLabel]: `${myPoss}%`, [rivalLabel]: `${rvPoss}%` },
  ];

  if (metrics.shotsOnTarget !== false || metrics.shotsOffTarget !== false) {
    teamSummaryRows.push({ Métrica: 'Tiros Totales', [myTeamLabel]: myTotalShots, [rivalLabel]: rvTotalShots });
  }
  if (metrics.shotsOnTarget !== false) {
    teamSummaryRows.push({ Métrica: 'Tiros a Puerta', [myTeamLabel]: myStats.shotsOnTarget || 0, [rivalLabel]: rvStats.shotsOnTarget || 0 });
  }
  if (metrics.shotsOffTarget !== false) {
    teamSummaryRows.push({ Métrica: 'Tiros Fuera', [myTeamLabel]: myStats.shotsOffTarget || 0, [rivalLabel]: rvStats.shotsOffTarget || 0 });
  }
  if (metrics.corners !== false) {
    teamSummaryRows.push({ Métrica: 'Córners', [myTeamLabel]: myStats.corners || 0, [rivalLabel]: rvStats.corners || 0 });
  }
  if (metrics.fouls !== false) {
    teamSummaryRows.push({ Métrica: 'Faltas', [myTeamLabel]: myStats.fouls || 0, [rivalLabel]: rvStats.fouls || 0 });
  }
  if (metrics.offsides !== false) {
    teamSummaryRows.push({ Métrica: 'Fueras de Juego', [myTeamLabel]: myStats.offsides || 0, [rivalLabel]: rvStats.offsides || 0 });
  }
  if (metrics.cards !== false) {
    teamSummaryRows.push(
      { Métrica: 'Tarjetas Amarillas', [myTeamLabel]: myStats.yellowCards || 0, [rivalLabel]: rvStats.yellowCards || 0 },
      { Métrica: 'Tarjetas Rojas', [myTeamLabel]: myStats.redCards || 0, [rivalLabel]: rvStats.redCards || 0 }
    );
  }

  // Sheet 2: Estadísticas Individuales (sin córners ni fueras de juego individuales)
  const { allPlayers, statsMap } = computeSingleMatchStats(match);

  const playerRows = allPlayers.map(p => {
    const s = statsMap[p.id];
    const rosterP = rosterPlayers.find(rp => rp.id === p.id);
    const evalEntry = rosterP?.evaluations?.find(ev => ev.matchId === match.id);
    const row: Record<string, string | number> = {
      Dorsal: p.number,
      Jugador: p.name,
      Rol: s?.isStarter ? 'Titular' : 'Suplente',
      Capitán: p.isCaptain ? 'Sí' : 'No',
    };
    if (metrics.minutes !== false) row['Minutos'] = s?.minutes ?? 0;
    row['Goles'] = s?.goals ?? 0;
    if (metrics.assists !== false) row['Asistencias'] = s?.assists ?? 0;
    if (metrics.shotsOnTarget !== false) row['Tiros a Puerta'] = s?.shotsOnTarget ?? 0;
    if (metrics.shotsOffTarget !== false) row['Tiros Fuera'] = s?.shotsOffTarget ?? 0;
    if (metrics.fouls !== false) row['Faltas'] = s?.fouls ?? 0;
    if (metrics.offsides !== false) row['Fueras de Juego'] = s?.offsides ?? 0;
    if (metrics.cards !== false) {
      row['Amarillas'] = s?.yellow ?? 0;
      row['Rojas'] = s?.red ?? 0;
    }
    row['Nota'] = evalEntry ? evalEntry.rating : '-';
    row['Observaciones'] = evalEntry?.notes || '';
    return row;
  });

  // Sheet 3: Cronología de Eventos
  const chronologicalEvents = [...(match.events || [])].sort((a, b) => (a.time || 0) - (b.time || 0));
  const eventRows = chronologicalEvents.map(ev => {
    const mainPlayer = allPlayers.find(p => p.id === ev.playerId) || rosterPlayers.find(p => p.id === ev.playerId);
    const secondPlayer =
      allPlayers.find(p => p.id === (ev.playerInId || ev.assistId)) ||
      rosterPlayers.find(p => p.id === (ev.playerInId || ev.assistId));

    let jugadorCell = '-';
    if (ev.type === 'own_goal' || ev.isOwnGoal) {
      if (ev.ownGoalSide === 'favor') {
        jugadorCell = `${rivalLabel} (P.P.)`;
      } else {
        jugadorCell = mainPlayer ? `(${mainPlayer.number}) ${mainPlayer.name} (P.P.)` : `${myTeamLabel} (P.P.)`;
      }
    } else if (ev.playerId === 'rival') {
      jugadorCell = rivalLabel;
    } else if (ev.playerId === 'team') {
      jugadorCell = myTeamLabel;
    } else if (mainPlayer) {
      jugadorCell = `(${mainPlayer.number}) ${mainPlayer.name}`;
    }

    return {
      Minuto: `${Math.floor((ev.time || 0) / 60)}'`,
      Tiempo: formatEventTime(ev.time || 0),
      Acción: getEventTypeLabel(ev.type, ev.playerId, ev),
      Jugador: jugadorCell,
      'Asistencia / Entra': secondPlayer ? `(${secondPlayer.number}) ${secondPlayer.name}` : '-',
      Detalle: ev.notes || ev.periodLabel || '',
    };
  });

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(teamSummaryRows), 'Resumen y Equipo');
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(playerRows), 'Estadisticas Jugadores');
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(eventRows), 'Cronologia');

  XLSX.writeFile(workbook, `Partido_${sanitizeFilename(rivalLabel)}_${dateKey}.xlsx`);
}

export async function exportSingleMatchToPDF(
  match: MatchRecord,
  rosterPlayers: Player[] = [],
  defaultTeamName = 'Nuestro Equipo',
  metricsConfig?: StatMetricsConfig
): Promise<void> {
  const myTeamLabel = match.myTeamName || defaultTeamName;
  const [{ default: jsPDF }, autoTableModule, assets] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
    preparePdfHeaderAssets(undefined, myTeamLabel),
  ]);
  const autoTable = (autoTableModule as any).default || autoTableModule;
  const metrics: StatMetricsConfig = metricsConfig || readLocalStatMetrics(match.teamId) || DEFAULT_STAT_METRICS;

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const rivalLabel = match.opponent || 'Rival';
  const isLocal = match.condition !== 'Visitante';
  const homeName = isLocal ? myTeamLabel : rivalLabel;
  const awayName = isLocal ? rivalLabel : myTeamLabel;
  const dateStr = match.date ? new Date(match.date).toLocaleDateString('es-ES') : undefined;
  const dateKey = match.date ? String(match.date).split('T')[0] : 'fecha';

  let currentY = drawPdfHeader(doc, {
    teamName: myTeamLabel,
    teamShield: assets.teamShield,
    amLogoDataUrl: assets.amLogoDataUrl,
    reportTitle: `ACTA DE PARTIDO · ${(match.matchType || 'Liga').toUpperCase()} · ${(match.condition || 'Local').toUpperCase()}`,
    subtitle: `${homeName} ${match.score.home} - ${match.score.away} ${awayName} · Duración: ${Math.round((match.duration || 0) / 60)} min`,
    dateStr,
    heightMm: 25,
  });

  const effectiveTeamStats = getEffectiveTeamStats(match);
  const myStats = effectiveTeamStats.myTeam;
  const rvStats = effectiveTeamStats.rival;
  const myPoss = myStats.possession ?? 50;
  const rvPoss = rvStats.possession ?? 100 - myPoss;
  const myTotalShots = (myStats.shotsOnTarget || 0) + (myStats.shotsOffTarget || 0);
  const rvTotalShots = (rvStats.shotsOnTarget || 0) + (rvStats.shotsOffTarget || 0);
  const myGoals = isLocal ? match.score.home : match.score.away;
  const rvGoals = isLocal ? match.score.away : match.score.home;
  const resText = match.matchResult || (myGoals > rvGoals ? 'Victoria' : myGoals < rvGoals ? 'Derrota' : 'Empate');
  const resTone = /victoria/i.test(resText) ? 'emerald' : /derrota/i.test(resText) ? 'rose' : 'amber';

  const kpis: PdfKpiItem[] = [
    { label: 'Marcador', value: `${match.score.home} - ${match.score.away}`, tone: resTone },
    { label: 'Resultado', value: resText, tone: resTone },
    { label: 'Posesión', value: `${myPoss}% - ${rvPoss}%`, tone: 'blue' },
    { label: 'Tiros', value: `${myTotalShots} vs ${rvTotalShots}`, tone: 'neutral' },
    { label: 'Córners', value: `${myStats.corners || 0} vs ${rvStats.corners || 0}`, tone: 'neutral' },
  ];
  currentY = drawPdfKpiStrip(doc, currentY, kpis);

  currentY = drawSectionBanner(doc, currentY, '1. Comparativa de Estadísticas de Equipo', pageW, PDF_MARGIN_X, {
    variant: 'slate',
    minContentAfterMm: 24,
    continuationTitle: 'ACTA DE PARTIDO',
    teamName: myTeamLabel,
  });

  const collectiveRows: string[][] = [[`${myPoss}%`, 'Posesión', `${rvPoss}%`]];
  if (metrics.shotsOnTarget !== false || metrics.shotsOffTarget !== false) {
    collectiveRows.push([String(myTotalShots), 'Tiros Totales', String(rvTotalShots)]);
  }
  if (metrics.shotsOnTarget !== false) {
    collectiveRows.push([String(myStats.shotsOnTarget || 0), 'Tiros a Puerta', String(rvStats.shotsOnTarget || 0)]);
  }
  if (metrics.shotsOffTarget !== false) {
    collectiveRows.push([String(myStats.shotsOffTarget || 0), 'Tiros Fuera', String(rvStats.shotsOffTarget || 0)]);
  }
  if (metrics.corners !== false) collectiveRows.push([String(myStats.corners || 0), 'Córners', String(rvStats.corners || 0)]);
  if (metrics.fouls !== false) collectiveRows.push([String(myStats.fouls || 0), 'Faltas', String(rvStats.fouls || 0)]);
  if (metrics.offsides !== false) collectiveRows.push([String(myStats.offsides || 0), 'Fueras de Juego', String(rvStats.offsides || 0)]);
  if (metrics.cards !== false) {
    collectiveRows.push(
      [String(myStats.yellowCards || 0), 'Tarjetas Amarillas', String(rvStats.yellowCards || 0)],
      [String(myStats.redCards || 0), 'Tarjetas Rojas', String(rvStats.redCards || 0)]
    );
  }

  const subtleCompact = getCompactTableStyles({ variant: 'subtle', fontSize: 8.0, headFontSize: 7.5, cellPadding: { top: 1.5, right: 2.2, bottom: 1.5, left: 2.2 } });
  autoTable(doc, {
    startY: currentY,
    margin: { left: PDF_MARGIN_X, right: PDF_MARGIN_X, top: 16, bottom: PDF_FOOTER_SPACE },
    ...subtleCompact,
    head: [sanitizePdfRow([myTeamLabel, 'Métrica Colectiva', rivalLabel])],
    body: sanitizePdfRows(collectiveRows),
    styles: { ...subtleCompact.styles, halign: 'center' },
    headStyles: { ...subtleCompact.headStyles, halign: 'center' },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 55 },
      1: { textColor: PDF_COLORS.SLATE_500 },
      2: { fontStyle: 'bold', cellWidth: 55 },
    },
  });

  currentY = ((doc as any).lastAutoTable?.finalY || currentY + 25) + 5;

  const { allPlayers, statsMap } = computeSingleMatchStats(match);
  currentY = drawSectionBanner(doc, currentY, '2. Estadísticas Individuales de los Jugadores', pageW, PDF_MARGIN_X, {
    rightText: `${allPlayers.length} convocados`,
    variant: 'emerald',
    minContentAfterMm: 22,
    continuationTitle: 'ACTA DE PARTIDO',
    teamName: myTeamLabel,
  });

  const playerCols: PrunableColumnDef[] = [
    { key: 'number', header: '#', width: 10, halign: 'center', fontStyle: 'bold' },
    { key: 'name', header: 'Jugador', halign: 'left', fontStyle: 'bold' },
    { key: 'role', header: 'Rol', width: 22, halign: 'center' },
  ];
  if (metrics.minutes !== false) playerCols.push({ key: 'min', header: 'Min.', width: 13, halign: 'center' });
  playerCols.push({ key: 'goals', header: 'Gol', width: 11, halign: 'center' });
  if (metrics.assists !== false) playerCols.push({ key: 'assists', header: 'Asis', width: 11, halign: 'center' });
  if (metrics.shotsOnTarget !== false) playerCols.push({ key: 'tp', header: 'T.P.', width: 11, halign: 'center' });
  if (metrics.shotsOffTarget !== false) playerCols.push({ key: 'tf', header: 'T.F.', width: 11, halign: 'center' });
  if (metrics.fouls !== false) playerCols.push({ key: 'fouls', header: 'Fal.', width: 11, halign: 'center' });
  if (metrics.offsides !== false) playerCols.push({ key: 'offsides', header: 'F.J.', width: 11, halign: 'center' });
  if (metrics.cards !== false) {
    playerCols.push({ key: 'yellow', header: 'Ama.', width: 11, halign: 'center' });
    playerCols.push({ key: 'red', header: 'Roj.', width: 11, halign: 'center' });
  }
  playerCols.push({ key: 'rating', header: 'Nota', width: 13, halign: 'center' });

  const playerRawBody = allPlayers.map(p => {
    const s = statsMap[p.id];
    const rosterP = rosterPlayers.find(rp => rp.id === p.id);
    const evalEntry = rosterP?.evaluations?.find(ev => ev.matchId === match.id);
    const row: (string | number)[] = [
      p.number,
      `${p.name}${p.isCaptain ? ' (C)' : ''}`,
      s?.isStarter ? 'Titular' : 'Suplente',
    ];
    if (metrics.minutes !== false) row.push(`${s?.minutes ?? 0}'`);
    row.push(s?.goals ?? 0);
    if (metrics.assists !== false) row.push(s?.assists ?? 0);
    if (metrics.shotsOnTarget !== false) row.push(s?.shotsOnTarget ?? 0);
    if (metrics.shotsOffTarget !== false) row.push(s?.shotsOffTarget ?? 0);
    if (metrics.fouls !== false) row.push(s?.fouls ?? 0);
    if (metrics.offsides !== false) row.push(s?.offsides ?? 0);
    if (metrics.cards !== false) row.push(s?.yellow ?? 0, s?.red ?? 0);
    row.push(evalEntry ? evalEntry.rating : '-');
    return row;
  });

  const prunedPlayers = pruneEmptyColumns(playerCols, playerRawBody, {
    alwaysKeep: ['number', 'name', 'role', 'goals'],
    tableWidthMm: pageW - PDF_MARGIN_X * 2,
  });
  const roleIdx = prunedPlayers.columnIndexByKey.role;
  const pNameIdx = prunedPlayers.columnIndexByKey.name ?? 1;

  autoTable(doc, {
    startY: currentY,
    margin: { left: PDF_MARGIN_X, right: PDF_MARGIN_X, top: 16, bottom: PDF_FOOTER_SPACE },
    showHead: 'everyPage',
    ...getCompactTableStyles({ fontSize: 7.5, headFontSize: 7.3, cellPadding: { top: 1.5, right: 1.8, bottom: 1.5, left: 1.8 } }),
    head: [prunedPlayers.head],
    body: prunedPlayers.body.length > 0
      ? prunedPlayers.body
      : [prunedPlayers.head.map((_, idx) => (idx === pNameIdx ? 'Sin jugadores registrados' : '-'))],
    columnStyles: prunedPlayers.columnStyles,
    willDrawPage: (data: any) => {
      if (data.pageNumber > 1) drawPdfContinuationHeader(doc, 'ACTA DE PARTIDO', myTeamLabel);
    },
    didParseCell: (data: any) => {
      if (data.section === 'head') data.cell.styles.halign = data.column.index === pNameIdx ? 'left' : 'center';
    },
    willDrawCell: (data: any) => {
      if (data.section === 'body' && prunedPlayers.body.length > 0 && data.column.index === roleIdx) {
        hideCellTextForPill(data);
      }
    },
    didDrawCell: (data: any) => {
      if (data.section === 'body' && prunedPlayers.body.length > 0 && data.column.index === roleIdx) {
        const txt = String(data.cell.__pillOriginalText || data.cell.raw || 'Suplente');
        drawPdfStatusPill(doc, data.cell, txt, txt === 'Titular' ? 'emerald' : 'slate');
      }
    },
  });

  currentY = ((doc as any).lastAutoTable?.finalY || currentY + 25) + 5;

  const chronologicalEvents = [...(match.events || [])].sort((a, b) => (a.time || 0) - (b.time || 0));
  if (chronologicalEvents.length > 0) {
    currentY = drawSectionBanner(doc, currentY, '3. Cronología de Eventos (Timeline)', pageW, PDF_MARGIN_X, {
      rightText: `${chronologicalEvents.length} eventos`,
      variant: 'slate',
      minContentAfterMm: 22,
      continuationTitle: 'ACTA DE PARTIDO · CRONOLOGÍA',
      teamName: myTeamLabel,
    });

    const timelineBody = chronologicalEvents.map(ev => {
      const mainPlayer = allPlayers.find(p => p.id === ev.playerId) || rosterPlayers.find(p => p.id === ev.playerId);
      const secondPlayer =
        allPlayers.find(p => p.id === (ev.playerInId || ev.assistId)) ||
        rosterPlayers.find(p => p.id === (ev.playerInId || ev.assistId));

      let detail = '';
      if (ev.type === 'sub') {
        detail = `Sale: ${mainPlayer ? `(${mainPlayer.number}) ${mainPlayer.name}` : '-'} -> Entra: ${secondPlayer ? `(${secondPlayer.number}) ${secondPlayer.name}` : '-'}`;
      } else if (ev.type === 'own_goal' || ev.isOwnGoal) {
        detail = ev.ownGoalSide === 'favor'
          ? `Gol en Propia (P.P.) de ${rivalLabel} a nuestro favor`
          : mainPlayer ? `(${mainPlayer.number}) ${mainPlayer.name} · Gol en Propia (P.P.)` : 'Gol en Propia (P.P.) en contra';
      } else if (ev.type === 'goal') {
        detail = ev.playerId === 'rival'
          ? `Gol de ${rivalLabel}`
          : `${mainPlayer ? `(${mainPlayer.number}) ${mainPlayer.name}` : '-'}${secondPlayer ? ` (Asist: ${secondPlayer.name})` : ''}`;
      } else if (ev.type === 'note' || ev.type === 'period_end') {
        detail = ev.notes || ev.periodLabel || '';
      } else if (ev.playerId === 'rival') detail = rivalLabel;
      else if (ev.playerId === 'team') detail = myTeamLabel;
      else detail = mainPlayer ? `(${mainPlayer.number}) ${mainPlayer.name}` : myTeamLabel;

      return [formatEventTime(ev.time || 0), getEventTypeLabel(ev.type, ev.playerId, ev), detail];
    });

    const timelineCols: PrunableColumnDef[] = [
      { key: 'time', header: 'Tiempo', width: 20, halign: 'center', fontStyle: 'bold' },
      { key: 'action', header: 'Acción', width: 46, halign: 'center' },
      { key: 'detail', header: 'Jugador / Detalle', halign: 'left' },
    ];
    const prunedTimeline = pruneEmptyColumns(timelineCols, timelineBody, {
      alwaysKeep: ['time', 'action', 'detail'],
      tableWidthMm: pageW - PDF_MARGIN_X * 2,
    });

    const resolveEventTone = (rawAction: string): PdfPillTone => {
      if (/gol.*favor/i.test(rawAction)) return 'emerald';
      if (/roja|en contra/i.test(rawAction)) return 'rose';
      if (/amarilla/i.test(rawAction)) return 'amber';
      if (/sustituci|asistencia/i.test(rawAction)) return 'blue';
      return 'slate';
    };

    autoTable(doc, {
      startY: currentY,
      margin: { left: PDF_MARGIN_X, right: PDF_MARGIN_X, top: 16, bottom: PDF_FOOTER_SPACE },
      showHead: 'everyPage',
      ...getCompactTableStyles({ variant: 'subtle', fontSize: 7.9, headFontSize: 7.4, cellPadding: { top: 1.5, right: 2.2, bottom: 1.5, left: 2.2 } }),
      head: [prunedTimeline.head],
      body: prunedTimeline.body,
      columnStyles: prunedTimeline.columnStyles,
      willDrawPage: (data: any) => {
        if (data.pageNumber > 1) drawPdfContinuationHeader(doc, 'ACTA DE PARTIDO · CRONOLOGÍA', myTeamLabel);
      },
      didParseCell: (data: any) => {
        if (data.section === 'head') data.cell.styles.halign = data.column.index === 2 ? 'left' : 'center';
      },
      willDrawCell: (data: any) => {
        if (data.section === 'body' && data.column.index === 1) hideCellTextForPill(data);
      },
      didDrawCell: (data: any) => {
        if (data.section === 'body' && data.column.index === 1) {
          const txt = String(data.cell.__pillOriginalText || data.cell.raw || '');
          drawPdfStatusPill(doc, data.cell, txt, resolveEventTone(txt));
        }
      },
    });

    currentY = ((doc as any).lastAutoTable?.finalY || currentY + 25) + 5;
  }

  if (match.notes && match.notes.trim()) {
    currentY = drawSectionBanner(doc, currentY, '4. Observaciones y Notas Tácticas', pageW, PDF_MARGIN_X, {
      variant: 'emerald',
      minContentAfterMm: 16,
      continuationTitle: 'ACTA DE PARTIDO',
      teamName: myTeamLabel,
    });
    doc.setFontSize(8.8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...PDF_COLORS.SLATE_700);
    const splitNotes = doc.splitTextToSize(sanitizePdfText(match.notes.trim()), pageW - PDF_MARGIN_X * 2);
    doc.text(splitNotes, PDF_MARGIN_X, currentY + 2.5);
  }

  drawPdfFooter(doc, myTeamLabel);
  doc.save(`Informe_Partido_${sanitizeFilename(rivalLabel)}_${dateKey}.pdf`);
}
