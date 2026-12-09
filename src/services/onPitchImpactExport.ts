import type {
  ImpactFilters,
  OnPitchImpactReport,
  PlayerOnPitchImpact,
  PlayerSplitImpact,
} from '../features/performance/domain/onPitchImpactCalculator';
import { drawPdfFooter, drawPdfHeader, preparePdfHeaderAssets } from './pdfHeaderHelper';
import {
  PDF_COLORS,
  PDF_FOOTER_SPACE,
  PDF_MARGIN_X,
  getPrimaryTableStyles,
  getSubtleTableStyles,
  sanitizePdfRow,
  sanitizePdfRows,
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
  return `${compMap[filters.matchType]} · ${venueMap[filters.venue]} · ${tierMap[filters.opponentTier]} · Mín. ${filters.minMinutes}' · ${report.validMatchesCount}/${report.totalCandidateMatches} partidos con cronología`;
}

function buildSplitSheetRows(players: PlayerOnPitchImpact[], split: 'all' | 'starter' | 'sub') {
  return players
    .filter(p => p[split].minutes > 0)
    .sort((a, b) => b[split].balancePer90 - a[split].balancePer90 || b[split].minutes - a[split].minutes)
    .map(p => {
      const s: PlayerSplitImpact = p[split];
      return {
        Dorsal: p.number || '-',
        Jugador: p.name,
        Posicion: p.position,
        Linea: p.positionBucket,
        Partidos: s.matchesWithMinutes,
        Minutos: Math.round(s.minutes),
        GF: s.gf,
        GC: s.gc,
        Balance: s.balance,
        "GF / 90'": round2(s.gfPer90),
        "GC / 90'": round2(s.gcPer90),
        "Balance / 90'": round2(s.balancePer90),
        'On / Off': s.onOffBalancePer90 !== null ? round2(s.onOffBalancePer90) : '—',
        'Min. Sin Él': Math.round(s.offMinutes),
        'Δ pts': s.deltaPoints,
        "Δ pts / 90'": round2(s.deltaPointsPer90),
        'Goles Propios': s.ownGoals,
        Asistencias: s.ownAssists,
        "G+A / 90'": round2(s.gaPer90),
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
        Grupo: bucket.group,
        Dorsal: p.number || '-',
        Jugador: p.name,
        Posicion: p.position,
        Minutos: Math.round(p.all.minutes),
        "GF / 90'": round2(p.all.gfPer90),
        "GC / 90'": round2(p.all.gcPer90),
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
      'Jugador A': `#${pair.playerANumber} ${pair.playerAName}`,
      'Jugador B': `#${pair.playerBNumber} ${pair.playerBName}`,
      Línea: pair.lineCategory,
      'Part. Juntos': pair.matchesTogether,
      'Min. Juntos': Math.round(pair.sharedMinutes),
      GF: pair.gf,
      GC: pair.gc,
      "GF / 90'": round2(pair.gfPer90),
      "GC / 90'": round2(pair.gcPer90),
      "Balance / 90'": round2(pair.balancePer90),
      'Δ pts': pair.deltaPoints,
      "Δ pts / 90'": round2(pair.deltaPointsPer90),
    }));
  XLSX.utils.book_append_sheet(wb, safeSheet(pairRows, `Sin parejas con al menos ${pairMinMinutes} min`), 'Parejas');

  const slug = (teamName || 'AM_Manager').replace(/[^a-zA-Z0-9_-]+/g, '_');
  XLSX.writeFile(wb, `${slug}_Impacto_En_Campo_90.xlsx`);
}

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
  const doc = new jsPDF({ orientation: 'landscape' });

  const resolvedTeamName = teamName || cacheService.get<Team[]>('teams', [])[0]?.name || 'Plantilla Oficial';
  const assets = await preparePdfHeaderAssets(teamShield, resolvedTeamName);

  const startY = drawPdfHeader(doc, {
    teamName: resolvedTeamName,
    teamShield: assets.teamShield,
    amLogoDataUrl: assets.amLogoDataUrl,
    reportTitle: "IMPACTO EN EL CAMPO (/ 90')",
    subtitle: formatFiltersLabel(filters, report),
  });

  const { differentialFactor, defensiveRock, bestSuperSub } = report.highlights;
  const highlightsData = sanitizePdfRows([
    [
      'Factor Diferencial (On/Off)',
      differentialFactor ? `#${differentialFactor.number} ${differentialFactor.name}` : 'Sin muestra suficiente',
      differentialFactor ? `On/Off ${fmtNullable(differentialFactor.all.onOffBalancePer90, true)} · ${Math.round(differentialFactor.all.minutes)}'` : '-',
    ],
    [
      'Seguro Defensivo (Menor GC/90)',
      defensiveRock ? `#${defensiveRock.number} ${defensiveRock.name}` : 'Sin muestra suficiente',
      defensiveRock ? `GC/90' ${fmtNum(defensiveRock.all.gcPer90)} · ${Math.round(defensiveRock.all.minutes)}'` : '-',
    ],
    [
      "Mejor Revulsivo (Suplente >= 45')",
      bestSuperSub ? `#${bestSuperSub.number} ${bestSuperSub.name}` : 'Sin muestra suficiente',
      bestSuperSub ? `Bal/90' ${fmtNum(bestSuperSub.sub.balancePer90, true)} · Var. pts/90' ${fmtNum(bestSuperSub.sub.deltaPointsPer90, true)}` : '-',
    ],
  ]);

  autoTable(doc, {
    startY,
    margin: { left: PDF_MARGIN_X, right: PDF_MARGIN_X, bottom: PDF_FOOTER_SPACE },
    head: [sanitizePdfRow(['Destacado Automático', 'Jugador', 'Métrica Clave'])],
    body: highlightsData,
    ...getSubtleTableStyles({ fontSize: 8, cellPadding: 2.4 }),
  });

  const afterHighlightsY = ((doc as any).lastAutoTable?.finalY || startY + 24) + 6;

  const generalRows = sanitizePdfRows([
    ...report.players
      .filter(p => p.all.minutes > 0)
      .map(p => [
        p.number || '-',
        p.name,
        p.position,
        `${Math.round(p.all.minutes)}'`,
        p.all.gf,
        p.all.gc,
        fmtNum(p.all.gfPer90),
        fmtNum(p.all.gcPer90),
        fmtNum(p.all.balancePer90, true),
        fmtNullable(p.all.onOffBalancePer90, true),
        p.all.deltaPoints > 0 ? `+${p.all.deltaPoints}` : String(p.all.deltaPoints),
        fmtNum(p.all.deltaPointsPer90, true),
        fmtNum(p.all.gaPer90),
      ]),
    [
      '-',
      'MEDIA DEL EQUIPO',
      'TOTAL',
      `${Math.round(report.totalTeamMinutes)}'`,
      report.totalTeamGF,
      report.totalTeamGC,
      fmtNum(report.teamAvgGfPer90),
      fmtNum(report.teamAvgGcPer90),
      fmtNum(report.teamAvgBalancePer90, true),
      '-',
      '-',
      fmtNum(report.teamAvgDeltaPointsPer90, true),
      '-',
    ],
  ]);

  const teamAvgRowIdx = generalRows.length - 1;
  autoTable(doc, {
    startY: afterHighlightsY,
    margin: { left: PDF_MARGIN_X, right: PDF_MARGIN_X, bottom: PDF_FOOTER_SPACE },
    head: [sanitizePdfRow(['#', 'Jugador', 'Pos.', 'Min', 'GF', 'GC', "GF/90'", "GC/90'", "Bal/90'", 'On/Off', 'Var. pts', "Var. pts/90'", "G+A/90'"])],
    body: generalRows,
    ...getPrimaryTableStyles({ fontSize: 7.5, cellPadding: 2.2 }),
    didParseCell: (data: any) => {
      if (data.section === 'body' && data.row.index === teamAvgRowIdx) {
        data.cell.styles.fillColor = PDF_COLORS.SLATE_100;
        data.cell.styles.textColor = PDF_COLORS.SLATE_900;
        data.cell.styles.fontStyle = 'bold';
      } else if (data.section === 'body' && (data.column.index === 8 || data.column.index === 9)) {
        const val = parseFloat(String(data.cell.raw || ''));
        if (Number.isFinite(val)) {
          data.cell.styles.fontStyle = 'bold';
          data.cell.styles.textColor = val > 0 ? PDF_COLORS.SUCCESS : val < 0 ? PDF_COLORS.DANGER : PDF_COLORS.SLATE_700;
        }
      }
    },
  });

  const topPairs = report.pairs.filter(pair => pair.sharedMinutes >= pairMinMinutes).slice(0, 10);
  if (topPairs.length > 0) {
    const pairsStartY = ((doc as any).lastAutoTable?.finalY || 140) + 7;
    autoTable(doc, {
      startY: pairsStartY > 165 ? undefined : pairsStartY,
      margin: { left: PDF_MARGIN_X, right: PDF_MARGIN_X, bottom: PDF_FOOTER_SPACE },
      head: [sanitizePdfRow(['Top Sociedades / Parejas', 'Línea', 'Min. juntos', 'GF', 'GC', "GF/90'", "GC/90'", "Bal/90'", "Var. pts/90'"])],
      body: sanitizePdfRows(
        topPairs.map(pair => [
          `#${pair.playerANumber} ${pair.playerAName} + #${pair.playerBNumber} ${pair.playerBName}`,
          pair.lineCategory.toUpperCase(),
          `${Math.round(pair.sharedMinutes)}'`,
          pair.gf,
          pair.gc,
          fmtNum(pair.gfPer90),
          fmtNum(pair.gcPer90),
          fmtNum(pair.balancePer90, true),
          fmtNum(pair.deltaPointsPer90, true),
        ])
      ),
      ...getSubtleTableStyles({ fontSize: 7.5, cellPadding: 2.2 }),
    });
  }

  drawPdfFooter(doc, resolvedTeamName);
  const slug = resolvedTeamName.replace(/[^a-zA-Z0-9_-]+/g, '_');
  doc.save(`${slug}_Impacto_En_Campo_90.pdf`);
}
