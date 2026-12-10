import type {
  ImpactFilters,
  OnPitchImpactReport,
  PlayerOnPitchImpact,
  PlayerSplitImpact,
} from '../features/performance/domain/onPitchImpactCalculator';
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
} from './pdfHeaderHelper';
import {
  PDF_COLORS,
  PDF_FOOTER_SPACE,
  PDF_MARGIN_X,
  getCompactTableStyles,
  pruneEmptyColumns,
  type PdfPillTone,
  type PrunableColumnDef,
} from './pdfTheme';
import { cacheService } from './cacheService';
import type { Team } from '../types';

const fmtNum = (n: number, signed = false): string => {
  const fixed = Number.isFinite(n) ? n.toFixed(2) : '0.00';
  if (signed && n > 0) return `+${fixed}`;
  return fixed;
};

const fmtNullable = (n: number | null, signed = false): string =>
  n === null || !Number.isFinite(n) ? '-' : fmtNum(n, signed);

const round2 = (n: number): number => Math.round(n * 100) / 100;

function formatFiltersLabel(filters: ImpactFilters, report: OnPitchImpactReport): string {
  const compMap = { all: 'Todas comp.', Liga: 'Liga', Copa: 'Copa/Torneo', Amistoso: 'Amistoso' };
  const venueMap = { all: 'Local y Visitante', home: 'Solo Local', away: 'Solo Visitante' };
  const tierMap = { all: 'Todos los rivales', top5: 'Top 5', bottom: 'Zona Baja' };
  return `${compMap[filters.matchType]} · ${venueMap[filters.venue]} · ${tierMap[filters.opponentTier]} · Mín. ${filters.minMinutes}' · ${report.validMatchesCount}/${report.totalCandidateMatches} partidos`;
}

function buildSplitSheetRows(players: PlayerOnPitchImpact[], split: 'all' | 'starter' | 'sub') {
  return players
    .filter(p => p[split].minutes > 0)
    .sort((a, b) => b[split].balancePer90 - a[split].balancePer90 || b[split].minutes - a[split].minutes)
    .map(p => {
      const s: PlayerSplitImpact = p[split];
      return {
        Dorsal: p.number || '-', Jugador: p.name, Posicion: p.position, Linea: p.positionBucket,
        Partidos: s.matchesWithMinutes, Minutos: Math.round(s.minutes), GF: s.gf, GC: s.gc, Balance: s.balance,
        "GF / 90'": round2(s.gfPer90), "GC / 90'": round2(s.gcPer90), "Balance / 90'": round2(s.balancePer90),
        'On / Off': s.onOffBalancePer90 !== null ? round2(s.onOffBalancePer90) : '—',
        'Min. Sin Él': Math.round(s.offMinutes), 'Δ pts': s.deltaPoints, "Δ pts / 90'": round2(s.deltaPointsPer90),
        'Goles Propios': s.ownGoals, Asistencias: s.ownAssists, "G+A / 90'": round2(s.gaPer90),
        '% Partic. Goles': `${Math.round(s.goalInvolvementPct)}%`,
      };
    });
}

export async function exportOnPitchImpactExcel(params: {
  report: OnPitchImpactReport;
  filters: ImpactFilters;
  teamName?: string;
  pairMinMinutes?: number;
}): Promise<void> {
  const XLSX = await import('xlsx');
  const { report, teamName, pairMinMinutes = 90 } = params;
  const wb = XLSX.utils.book_new();
  const safeSheet = (rows: Record<string, string | number>[], fallbackLabel: string) =>
    XLSX.utils.json_to_sheet(rows.length > 0 ? rows : [{ Info: fallbackLabel }]);

  XLSX.utils.book_append_sheet(wb, safeSheet(buildSplitSheetRows(report.players, 'all'), 'Sin registros en Acumulado'), 'Acumulado_90');
  XLSX.utils.book_append_sheet(wb, safeSheet(buildSplitSheetRows(report.players, 'starter'), 'Sin registros de Titulares'), 'Titulares_90');
  XLSX.utils.book_append_sheet(wb, safeSheet(buildSplitSheetRows(report.players, 'sub'), 'Sin registros de Suplentes'), 'Suplentes_90');

  const posRows: Record<string, string | number>[] = [];
  for (const bucket of report.byPosition) {
    for (const p of bucket.players) {
      posRows.push({
        Grupo: bucket.group, Dorsal: p.number || '-', Jugador: p.name, Posicion: p.position,
        Minutos: Math.round(p.all.minutes), "GF / 90'": round2(p.all.gfPer90), "GC / 90'": round2(p.all.gcPer90),
        "Balance / 90'": round2(p.all.balancePer90),
        'On / Off': p.all.onOffBalancePer90 !== null ? round2(p.all.onOffBalancePer90) : '—',
        "Δ pts / 90'": round2(p.all.deltaPointsPer90),
      });
    }
  }
  XLSX.utils.book_append_sheet(wb, safeSheet(posRows, 'Sin datos por posición'), 'Por_Posicion');

  const pairRows = report.pairs
    .filter(pair => pair.sharedMinutes >= pairMinMinutes)
    .map(pair => ({
      'Jugador A': `#${pair.playerANumber} ${pair.playerAName}`, 'Jugador B': `#${pair.playerBNumber} ${pair.playerBName}`,
      Línea: pair.lineCategory, 'Part. Juntos': pair.matchesTogether, 'Min. Juntos': Math.round(pair.sharedMinutes),
      GF: pair.gf, GC: pair.gc, "GF / 90'": round2(pair.gfPer90), "GC / 90'": round2(pair.gcPer90),
      "Balance / 90'": round2(pair.balancePer90), 'Δ pts': pair.deltaPoints, "Δ pts / 90'": round2(pair.deltaPointsPer90),
    }));
  XLSX.utils.book_append_sheet(wb, safeSheet(pairRows, `Sin parejas con al menos ${pairMinMinutes} min`), 'Parejas');

  const slug = (teamName || 'AM_Manager').replace(/[^a-zA-Z0-9_-]+/g, '_');
  XLSX.writeFile(wb, `${slug}_Impacto_En_Campo_90.xlsx`);
}

function resolveSignedTone(rawText: string): PdfPillTone {
  const num = parseFloat(rawText.replace(/[^0-9.+-]/g, ''));
  if (!Number.isFinite(num) || num === 0) return 'slate';
  return num > 0 ? 'emerald' : 'rose';
}

const GENERAL_IMPACT_COLS: PrunableColumnDef[] = [
  { key: 'number', header: '#', width: 11, halign: 'center', fontStyle: 'bold' },
  { key: 'name', header: 'Jugador', halign: 'left', fontStyle: 'bold' },
  { key: 'position', header: 'Pos.', width: 16, halign: 'center' },
  { key: 'minutes', header: 'Min', width: 16, halign: 'center' },
  { key: 'gf', header: 'GF', width: 12, halign: 'center' },
  { key: 'gc', header: 'GC', width: 12, halign: 'center' },
  { key: 'gfPer90', header: "GF/90'", width: 17, halign: 'center' },
  { key: 'gcPer90', header: "GC/90'", width: 17, halign: 'center' },
  { key: 'balancePer90', header: "Bal/90'", width: 21, halign: 'center' },
  { key: 'onOff', header: 'On/Off', width: 21, halign: 'center' },
  { key: 'deltaPts', header: 'Var. pts', width: 17, halign: 'center' },
  { key: 'deltaPtsPer90', header: "Var. pts/90'", width: 22, halign: 'center' },
  { key: 'gaPer90', header: "G+A/90'", width: 17, halign: 'center' },
];

const PAIRS_COLS: PrunableColumnDef[] = [
  { key: 'pair', header: 'Sociedad / Pareja', halign: 'left', fontStyle: 'bold' },
  { key: 'line', header: 'Línea', width: 24, halign: 'center' },
  { key: 'mins', header: 'Min. juntos', width: 22, halign: 'center' },
  { key: 'gf', header: 'GF', width: 14, halign: 'center' },
  { key: 'gc', header: 'GC', width: 14, halign: 'center' },
  { key: 'gfPer90', header: "GF/90'", width: 20, halign: 'center' },
  { key: 'gcPer90', header: "GC/90'", width: 20, halign: 'center' },
  { key: 'balancePer90', header: "Bal/90'", width: 24, halign: 'center' },
  { key: 'deltaPtsPer90', header: "Var. pts/90'", width: 24, halign: 'center' },
];

export async function exportOnPitchImpactPdf(params: {
  report: OnPitchImpactReport;
  filters: ImpactFilters;
  teamName?: string;
  teamShield?: string;
  pairMinMinutes?: number;
}): Promise<void> {
  const [{ default: jsPDF }, autoTableModule] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ]);
  const autoTable = (autoTableModule as any).default || autoTableModule;

  const { report, filters, teamName, teamShield, pairMinMinutes = 90 } = params;
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const resolvedTeamName = teamName || cacheService.get<Team[]>('teams', [])[0]?.name || 'Plantilla Oficial';
  const assets = await preparePdfHeaderAssets(teamShield, resolvedTeamName);

  let y = drawPdfHeader(doc, {
    teamName: resolvedTeamName,
    teamShield: assets.teamShield,
    amLogoDataUrl: assets.amLogoDataUrl,
    reportTitle: "IMPACTO EN EL CAMPO (/ 90')",
    subtitle: formatFiltersLabel(filters, report),
    heightMm: 25,
  });

  const { differentialFactor, defensiveRock, bestSuperSub } = report.highlights;
  const kpis: PdfKpiItem[] = [
    { label: 'Partidos Analizados', value: `${report.validMatchesCount} / ${report.totalCandidateMatches}`, tone: 'neutral' },
    {
      label: "Media Bal./90'",
      value: fmtNum(report.teamAvgBalancePer90, true),
      tone: report.teamAvgBalancePer90 > 0 ? 'emerald' : report.teamAvgBalancePer90 < 0 ? 'rose' : 'neutral',
    },
    {
      label: 'Factor Diferencial',
      value: differentialFactor
        ? `#${differentialFactor.number} ${differentialFactor.name} (${fmtNullable(differentialFactor.all.onOffBalancePer90, true)})`
        : 'Sin muestra',
      tone: 'emerald',
    },
    {
      label: 'Seguro Defensivo',
      value: defensiveRock ? `#${defensiveRock.number} ${defensiveRock.name} (${fmtNum(defensiveRock.all.gcPer90)})` : 'Sin muestra',
      tone: 'blue',
    },
    {
      label: 'Mejor Revulsivo',
      value: bestSuperSub ? `#${bestSuperSub.number} ${bestSuperSub.name} (${fmtNum(bestSuperSub.sub.balancePer90, true)})` : 'Sin muestra',
      tone: 'amber',
    },
  ];
  y = drawPdfKpiStrip(doc, y, kpis);

  y = drawSectionBanner(doc, y, 'Rendimiento Colectivo por Jugador (Normalizado cada 90 min)', pageW, PDF_MARGIN_X, {
    rightText: `${report.players.filter(p => p.all.minutes > 0).length} jugadores`,
    variant: 'emerald',
    minContentAfterMm: 24,
    continuationTitle: "IMPACTO EN EL CAMPO (/ 90')",
    teamName: resolvedTeamName,
  });

  const activeImpactPlayers = report.players.filter(p => p.all.minutes > 0);
  const rawGeneralRows = [
    ...activeImpactPlayers.map(p => [
      p.number || '-', p.name, p.position || '-', `${Math.round(p.all.minutes)}'`,
      p.all.gf, p.all.gc, fmtNum(p.all.gfPer90), fmtNum(p.all.gcPer90),
      fmtNum(p.all.balancePer90, true), fmtNullable(p.all.onOffBalancePer90, true),
      p.all.deltaPoints > 0 ? `+${p.all.deltaPoints}` : String(p.all.deltaPoints),
      fmtNum(p.all.deltaPointsPer90, true), fmtNum(p.all.gaPer90),
    ]),
    [
      '-', 'MEDIA DEL EQUIPO', 'TOTAL', `${Math.round(report.totalTeamMinutes)}'`,
      report.totalTeamGF, report.totalTeamGC, fmtNum(report.teamAvgGfPer90), fmtNum(report.teamAvgGcPer90),
      fmtNum(report.teamAvgBalancePer90, true), '-', '-', fmtNum(report.teamAvgDeltaPointsPer90, true), '-',
    ],
  ];

  const prunedGeneral = pruneEmptyColumns(GENERAL_IMPACT_COLS, rawGeneralRows, {
    alwaysKeep: ['number', 'name', 'minutes', 'balancePer90', 'onOff'],
    tableWidthMm: pageW - PDF_MARGIN_X * 2,
  });
  const teamAvgRowIdx = prunedGeneral.body.length - 1;
  const balColIdx = prunedGeneral.columnIndexByKey.balancePer90;
  const onOffColIdx = prunedGeneral.columnIndexByKey.onOff;
  const nameColIdx = prunedGeneral.columnIndexByKey.name ?? 1;

  autoTable(doc, {
    startY: y,
    margin: { left: PDF_MARGIN_X, right: PDF_MARGIN_X, top: 16, bottom: PDF_FOOTER_SPACE },
    showHead: 'everyPage',
    ...getCompactTableStyles({ fontSize: 7.5, headFontSize: 7.3, cellPadding: { top: 1.5, right: 2.0, bottom: 1.5, left: 2.0 } }),
    head: [prunedGeneral.head],
    body: prunedGeneral.body,
    columnStyles: prunedGeneral.columnStyles,
    willDrawPage: (data: any) => {
      if (data.pageNumber > 1) drawPdfContinuationHeader(doc, "IMPACTO EN EL CAMPO (/ 90')", resolvedTeamName);
    },
    didParseCell: (data: any) => {
      if (data.section === 'head') {
        data.cell.styles.halign = data.column.index === nameColIdx ? 'left' : 'center';
      } else if (data.section === 'body' && data.row.index === teamAvgRowIdx) {
        data.cell.styles.fillColor = PDF_COLORS.SLATE_100;
        data.cell.styles.textColor = PDF_COLORS.SLATE_900;
        data.cell.styles.fontStyle = 'bold';
      }
    },
    willDrawCell: (data: any) => {
      if (data.section !== 'body' || data.row.index === teamAvgRowIdx) return;
      if (data.column.index === balColIdx || data.column.index === onOffColIdx) {
        hideCellTextForPill(data);
      }
    },
    didDrawCell: (data: any) => {
      if (data.section !== 'body' || data.row.index === teamAvgRowIdx) return;
      if (data.column.index === balColIdx || data.column.index === onOffColIdx) {
        const txt = String(data.cell.__pillOriginalText || data.cell.raw || '-');
        drawPdfStatusPill(doc, data.cell, txt, resolveSignedTone(txt));
      }
    },
  });

  const topPairs = report.pairs.filter(pair => pair.sharedMinutes >= pairMinMinutes).slice(0, 10);
  if (topPairs.length > 0) {
    let pairsY = ((doc as any).lastAutoTable?.finalY || y + 30) + 5;
    pairsY = drawSectionBanner(doc, pairsY, `Top Sociedades / Parejas (>= ${pairMinMinutes}' juntos)`, pageW, PDF_MARGIN_X, {
      rightText: `${topPairs.length} parejas`,
      variant: 'slate',
      minContentAfterMm: 22,
      continuationTitle: "IMPACTO EN EL CAMPO (/ 90') · PAREJAS",
      teamName: resolvedTeamName,
    });

    const prunedPairs = pruneEmptyColumns(
      PAIRS_COLS,
      topPairs.map(pair => [
        `#${pair.playerANumber} ${pair.playerAName} + #${pair.playerBNumber} ${pair.playerBName}`,
        pair.lineCategory.toUpperCase(),
        `${Math.round(pair.sharedMinutes)}'`,
        pair.gf, pair.gc, fmtNum(pair.gfPer90), fmtNum(pair.gcPer90),
        fmtNum(pair.balancePer90, true), fmtNum(pair.deltaPointsPer90, true),
      ]),
      { alwaysKeep: ['pair', 'mins', 'balancePer90'], tableWidthMm: pageW - PDF_MARGIN_X * 2 }
    );
    const pBalIdx = prunedPairs.columnIndexByKey.balancePer90;
    const pPairIdx = prunedPairs.columnIndexByKey.pair ?? 0;

    autoTable(doc, {
      startY: pairsY,
      margin: { left: PDF_MARGIN_X, right: PDF_MARGIN_X, top: 16, bottom: PDF_FOOTER_SPACE },
      showHead: 'everyPage',
      ...getCompactTableStyles({ variant: 'subtle', fontSize: 7.6, headFontSize: 7.4, cellPadding: { top: 1.5, right: 2.0, bottom: 1.5, left: 2.0 } }),
      head: [prunedPairs.head],
      body: prunedPairs.body,
      columnStyles: prunedPairs.columnStyles,
      willDrawPage: (data: any) => {
        if (data.pageNumber > 1) drawPdfContinuationHeader(doc, "IMPACTO EN EL CAMPO (/ 90')", resolvedTeamName);
      },
      didParseCell: (data: any) => {
        if (data.section === 'head') data.cell.styles.halign = data.column.index === pPairIdx ? 'left' : 'center';
      },
      willDrawCell: (data: any) => {
        if (data.section === 'body' && data.column.index === pBalIdx) hideCellTextForPill(data);
      },
      didDrawCell: (data: any) => {
        if (data.section === 'body' && data.column.index === pBalIdx) {
          const txt = String(data.cell.__pillOriginalText || data.cell.raw || '-');
          drawPdfStatusPill(doc, data.cell, txt, resolveSignedTone(txt));
        }
      },
    });
  }

  drawPdfFooter(doc, resolvedTeamName);
  const slug = resolvedTeamName.replace(/[^a-zA-Z0-9_-]+/g, '_');
  doc.save(`${slug}_Impacto_En_Campo_90.pdf`);
}
