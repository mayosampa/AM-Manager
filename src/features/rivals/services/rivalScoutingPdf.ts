import { RivalTeam } from '../../../types';
import { RivalHeadToHeadSummary } from './rivalsService';
import {
  drawPdfContinuationHeader,
  drawPdfFooter,
  drawPdfHeader,
  drawPdfKpiStrip,
  drawPdfStatusPill,
  drawSectionBanner,
  hideCellTextForPill,
  preparePdfHeaderAssets,
  type PdfKpiItem,
} from '../../../services/pdfHeaderHelper';
import {
  PDF_FOOTER_SPACE,
  PDF_MARGIN_X,
  getCompactTableStyles,
  pruneEmptyColumns,
  sanitizePdfRow,
  sanitizePdfRows,
  type PdfPillTone,
  type PrunableColumnDef,
} from '../../../services/pdfTheme';

export function buildRivalScoutingWhatsappText(
  rival: RivalTeam,
  teamName: string,
  h2h?: RivalHeadToHeadSummary
): string {
  const s = rival.scouting;
  const lines: string[] = [
    `🔍 *INFORME DE SCOUTING — vs ${rival.name.toUpperCase()}*`,
    `🛡️ Club Analizador: ${teamName}`,
  ];

  if (rival.stadium || rival.pitchInfo) {
    lines.push(
      `🏟️ Campo: ${rival.stadium || 'Por definir'}${rival.pitchInfo ? ` (${rival.pitchInfo})` : ''}`
    );
  }

  if (h2h && h2h.played > 0) {
    lines.push(
      `📊 Historial (${h2h.played} PJ): ${h2h.wins}V - ${h2h.draws}E - ${h2h.losses}D (${h2h.goalsFor} GF / ${h2h.goalsAgainst} GC)`
    );
  }

  lines.push(
    '',
    `⚙️ *ESTRUCTURA Y ESTILO*`,
    `• Sistema Base: ${s.baseFormation || '1-4-4-2'}${s.defensiveFormation ? ` (Def: ${s.defensiveFormation})` : ''}`,
    `• Estilo de Juego: ${s.playingStyle || 'No especificado'}`,
    `• Bloque Defensivo: ${s.defensivePhase?.blockHeight || 'Bloque Medio'}`
  );

  lines.push(
    '',
    `⚔️ *4 FASES DEL JUEGO*`,
    `• Salida de Balón: ${s.attackPhase?.buildUp || '-'}`,
    `• Progresión y Finalización: ${s.attackPhase?.progressionAndFinish || '-'}`,
    `• Debilidades a Explotar: ${s.defensivePhase?.weaknessesToExploit || '-'}`,
    `• Transición Ofensiva (Rival): ${s.transitions?.offensiveTransition || '-'}`,
    `• Transición Defensiva (Tras pérdida): ${s.transitions?.defensiveTransition || '-'}`
  );

  if (s.setPieces?.attackingCornersAndFreeKicks || s.setPieces?.defendingCornersAndFreeKicks) {
    lines.push(
      '',
      `🎯 *BALÓN PARADO (ABP)*`,
      `• ABP a Favor (Rival): ${s.setPieces?.attackingCornersAndFreeKicks || '-'}`,
      `• ABP en Contra (Rival): ${s.setPieces?.defendingCornersAndFreeKicks || '-'}`
    );
  }

  if (s.keyPlayers && s.keyPlayers.length > 0) {
    lines.push('', `⚠️ *JUGADORES CLAVE*`);
    for (const kp of s.keyPlayers) {
      const icon = kp.threatLevel === 'Alta' ? '🔴' : kp.threatLevel === 'Media' ? '🟡' : '🟢';
      lines.push(
        `${icon} #${kp.number || '?'} ${kp.name} (${kp.position || '-'}, ${kp.foot || 'Diestro'}) — ${kp.notes || 'Sin observaciones'}`
      );
    }
  }

  if (s.generalPlanAndKeys) {
    lines.push('', `🗝️ *CLAVES DEL PARTIDO*`, s.generalPlanAndKeys);
  }

  if (s.freeNotes) {
    lines.push('', `📝 *NOTAS Y OBSERVACIONES*`, s.freeNotes);
  }

  return lines.join('\n');
}

export async function exportRivalScoutingPDF(
  rival: RivalTeam,
  teamName: string,
  h2h?: RivalHeadToHeadSummary
): Promise<void> {
  const [{ default: jsPDF }, autoTableModule, assets] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
    preparePdfHeaderAssets(undefined, teamName),
  ]);
  const autoTable = (autoTableModule as any).default || autoTableModule;

  const s = rival.scouting;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();

  const stadiumStr = `Estadio: ${rival.stadium || 'No especificado'}${rival.pitchInfo ? ` (${rival.pitchInfo})` : ''}`;
  const updatedDate = s.updatedAt ? new Date(s.updatedAt).toLocaleDateString('es-ES') : undefined;
  const h2hText = h2h && h2h.played > 0
    ? `${h2h.played} PJ (${h2h.wins}V-${h2h.draws}E-${h2h.losses}D · ${h2h.goalsFor}:${h2h.goalsAgainst})`
    : 'Sin enfrentamientos previos';

  let nextY = drawPdfHeader(doc, {
    teamName,
    teamShield: assets.teamShield,
    amLogoDataUrl: assets.amLogoDataUrl,
    reportTitle: `INFORME TÁCTICO DE RIVAL · ${rival.name.toUpperCase()}`,
    subtitle: `${stadiumStr} · H2H: ${h2hText}`,
    dateStr: updatedDate ? `Act. ${updatedDate}` : undefined,
    heightMm: 25,
  });

  const kpis: PdfKpiItem[] = [
    { label: 'Sistema Base', value: s.baseFormation || '1-4-4-2', tone: 'emerald' },
    { label: 'Sistema Def.', value: s.defensiveFormation || s.baseFormation || '1-4-4-2', tone: 'blue' },
    { label: 'Altura de Bloque', value: s.defensivePhase?.blockHeight || 'Bloque Medio', tone: 'amber' },
    { label: 'Estilo de Juego', value: s.playingStyle || 'Combinativo', tone: 'neutral' },
  ];
  nextY = drawPdfKpiStrip(doc, nextY, kpis);

  nextY = drawSectionBanner(doc, nextY, '1. Análisis por Fases del Juego y Balón Parado', pageW, PDF_MARGIN_X, {
    variant: 'emerald',
    minContentAfterMm: 26,
    continuationTitle: `SCOUTING · ${rival.name.toUpperCase()}`,
    teamName,
  });

  autoTable(doc, {
    startY: nextY,
    margin: { left: PDF_MARGIN_X, right: PDF_MARGIN_X, top: 16, bottom: PDF_FOOTER_SPACE },
    showHead: 'everyPage',
    ...getCompactTableStyles({ variant: 'subtle', fontSize: 8.1, headFontSize: 7.6, cellPadding: { top: 1.7, right: 2.3, bottom: 1.7, left: 2.3 } }),
    head: [sanitizePdfRow(['Fase Táctica', 'Comportamiento del Rival'])],
    body: sanitizePdfRows([
      ['Ataque - Salida de Balón', s.attackPhase?.buildUp || 'Sin especificar'],
      ['Ataque - Progresión y Finalización', s.attackPhase?.progressionAndFinish || 'Sin especificar'],
      ['Defensa - Debilidades a Explotar', s.defensivePhase?.weaknessesToExploit || 'Sin especificar'],
      ['Transición Ofensiva (Contraataque)', s.transitions?.offensiveTransition || 'Sin especificar'],
      ['Transición Defensiva (Tras Pérdida)', s.transitions?.defensiveTransition || 'Sin especificar'],
      ['ABP Ofensivo (Córners / Faltas a favor)', s.setPieces?.attackingCornersAndFreeKicks || 'Sin especificar'],
      ['ABP Defensivo (Córners / Faltas en contra)', s.setPieces?.defendingCornersAndFreeKicks || 'Sin especificar'],
    ]),
    willDrawPage: (data: any) => {
      if (data.pageNumber > 1) drawPdfContinuationHeader(doc, `SCOUTING · ${rival.name.toUpperCase()}`, teamName);
    },
    columnStyles: {
      0: { cellWidth: 58, fontStyle: 'bold' },
      1: { cellWidth: pageW - PDF_MARGIN_X * 2 - 58 },
    },
  });

  nextY = ((doc as any).lastAutoTable?.finalY || 130) + 5;

  nextY = drawSectionBanner(doc, nextY, '2. Referencias Tácticas / Jugadores Clave', pageW, PDF_MARGIN_X, {
    rightText: `${(s.keyPlayers || []).length} registrados`,
    variant: 'slate',
    minContentAfterMm: 22,
    continuationTitle: `SCOUTING · ${rival.name.toUpperCase()}`,
    teamName,
  });

  const kpCols: PrunableColumnDef[] = [
    { key: 'number', header: 'Dor.', width: 14, halign: 'center', fontStyle: 'bold' },
    { key: 'ref', header: 'Referencia Táctica', width: 38, halign: 'left', fontStyle: 'bold' },
    { key: 'position', header: 'Pos.', width: 20, halign: 'center' },
    { key: 'foot', header: 'Pierna', width: 20, halign: 'center' },
    { key: 'threat', header: 'Amenaza', width: 25, halign: 'center' },
    { key: 'notes', header: 'Características / Cómo defenderle', halign: 'left' },
  ];

  const keyPlayerRows = (s.keyPlayers || []).length > 0
    ? s.keyPlayers.map(kp => [
        kp.number || '-', kp.name || '-', kp.position || '-',
        kp.foot || '-', kp.threatLevel || 'Media', kp.notes || '-',
      ])
    : [['-', 'Sin jugadores clave destacados', '-', '-', '-', '-']];

  const prunedKp = pruneEmptyColumns(kpCols, keyPlayerRows, {
    alwaysKeep: ['number', 'ref', 'threat'],
    tableWidthMm: pageW - PDF_MARGIN_X * 2,
  });
  const threatIdx = prunedKp.columnIndexByKey.threat;
  const refIdx = prunedKp.columnIndexByKey.ref ?? 1;

  autoTable(doc, {
    startY: nextY,
    margin: { left: PDF_MARGIN_X, right: PDF_MARGIN_X, top: 16, bottom: PDF_FOOTER_SPACE },
    showHead: 'everyPage',
    ...getCompactTableStyles({ variant: 'subtle', fontSize: 8.0, headFontSize: 7.5, cellPadding: { top: 1.6, right: 2.2, bottom: 1.6, left: 2.2 } }),
    head: [prunedKp.head],
    body: prunedKp.body,
    columnStyles: prunedKp.columnStyles,
    willDrawPage: (data: any) => {
      if (data.pageNumber > 1) drawPdfContinuationHeader(doc, `SCOUTING · ${rival.name.toUpperCase()}`, teamName);
    },
    didParseCell: (data: any) => {
      if (data.section === 'head') data.cell.styles.halign = data.column.index === refIdx ? 'left' : 'center';
    },
    willDrawCell: (data: any) => {
      if (data.section === 'body' && data.column.index === threatIdx) hideCellTextForPill(data);
    },
    didDrawCell: (data: any) => {
      if (data.section === 'body' && data.column.index === threatIdx) {
        const txt = String(data.cell.__pillOriginalText || data.cell.raw || 'Media');
        const tone: PdfPillTone = /alta/i.test(txt) ? 'rose' : /controlada/i.test(txt) ? 'emerald' : 'amber';
        drawPdfStatusPill(doc, data.cell, txt, tone);
      }
    },
  });

  nextY = ((doc as any).lastAutoTable?.finalY || 180) + 5;

  const notesLogStr = (s.notesLog || []).map(n => `[${n.date}] ${n.text}`).join('\n');
  const combinedFreeNotes = [s.freeNotes || '', notesLogStr].filter(Boolean).join('\n\n') || 'Sin notas adicionales';

  nextY = drawSectionBanner(doc, nextY, '3. Plan de Partido y Bitácora de Scouting', pageW, PDF_MARGIN_X, {
    variant: 'emerald',
    minContentAfterMm: 22,
    continuationTitle: `SCOUTING · ${rival.name.toUpperCase()}`,
    teamName,
  });

  autoTable(doc, {
    startY: nextY,
    margin: { left: PDF_MARGIN_X, right: PDF_MARGIN_X, top: 16, bottom: PDF_FOOTER_SPACE },
    ...getCompactTableStyles({ variant: 'subtle', fontSize: 8.1, headFontSize: 7.6, cellPadding: { top: 2.0, right: 2.5, bottom: 2.0, left: 2.5 } }),
    head: [sanitizePdfRow(['Claves del Partido (Plan Propio)', 'Cuaderno de Notas Libres y Bitácora'])],
    body: sanitizePdfRows([[s.generalPlanAndKeys || 'Sin claves definidas', combinedFreeNotes]]),
    columnStyles: {
      0: { cellWidth: (pageW - PDF_MARGIN_X * 2) / 2 },
      1: { cellWidth: (pageW - PDF_MARGIN_X * 2) / 2 },
    },
  });

  drawPdfFooter(doc, teamName);
  const safeName = rival.name.replace(/[^a-zA-Z0-9_-]/g, '_');
  doc.save(`Scouting_${safeName}.pdf`);
}
