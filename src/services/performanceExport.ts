import { Team } from '../types';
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
  PDF_FOOTER_SPACE,
  PDF_MARGIN_X,
  getCompactTableStyles,
  pruneEmptyColumns,
  type PdfPillTone,
  type PrunableColumnDef,
} from './pdfTheme';
import { cacheService } from './cacheService';
import {
  formatPerformanceCellValue,
  STATS_CATALOG_ITEMS,
  type EnrichedPlayerPerformanceRow,
  type PerformanceColumnKey,
  type PerformanceStatsConfig,
} from '../features/performance/domain/statsCatalog';

export async function exportPerformanceToExcel(
  rows: EnrichedPlayerPerformanceRow[],
  config: PerformanceStatsConfig
): Promise<void> {
  const XLSX = await import('xlsx');
  const activeCols = STATS_CATALOG_ITEMS.filter(item => config.columns[item.key]);

  const dataToExport = rows.map(r => {
    const out: Record<string, string | number> = {
      Dorsal: r.number,
      Nombre: r.name,
    };
    activeCols.forEach(col => {
      out[col.shortLabel] = formatPerformanceCellValue(r, col.key);
    });
    return out;
  });

  const worksheet = XLSX.utils.json_to_sheet(dataToExport);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Estadisticas');
  XLSX.writeFile(workbook, 'AM_Manager_Estadisticas.xlsx');
}

const PILL_COLUMN_KEYS = new Set<PerformanceColumnKey>([
  'yellowCycle',
  'rating',
  'balancePer90',
  'onOff',
  'deltaPtsPer90',
]);

function resolvePerformancePillTone(key: PerformanceColumnKey, text: string): PdfPillTone {
  if (key === 'yellowCycle') {
    if (/Sanc/i.test(text)) return 'rose';
    if (/Aper/i.test(text)) return 'amber';
    return 'slate';
  }
  const num = parseFloat(text.replace(/[^0-9.+-]/g, ''));
  if (!Number.isFinite(num)) return 'slate';
  if (key === 'rating') {
    if (num >= 7.5) return 'emerald';
    if (num >= 6.0) return 'amber';
    return 'rose';
  }
  if (num > 0) return 'emerald';
  if (num < 0) return 'rose';
  return 'slate';
}

export async function exportPerformanceToPDF(
  rows: EnrichedPlayerPerformanceRow[],
  config: PerformanceStatsConfig,
  teamName?: string,
  teamShield?: string
): Promise<void> {
  const [{ default: jsPDF }, autoTableModule] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ]);
  const autoTable = (autoTableModule as any).default || autoTableModule;
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();

  const resolvedTeamName =
    teamName || cacheService.get<Team[]>('teams', [])[0]?.name || 'Plantilla Oficial';
  const assets = await preparePdfHeaderAssets(teamShield, resolvedTeamName);

  let y = drawPdfHeader(doc, {
    teamName: resolvedTeamName,
    teamShield: assets.teamShield,
    amLogoDataUrl: assets.amLogoDataUrl,
    reportTitle: 'INFORME DE RENDIMIENTO DE PLANTILLA',
    subtitle: 'Estadísticas individuales y métricas acumuladas de temporada',
    heightMm: 25,
  });

  const maxMatches = rows.reduce((m, r) => Math.max(m, r.pj), 0);
  const totalGoals = rows.reduce((s, r) => s + r.goals, 0);
  const totalAssists = rows.reduce((s, r) => s + r.assists, 0);
  const ratedRows = rows.filter(r => r.rating > 0);
  const avgRating =
    ratedRows.length > 0
      ? (ratedRows.reduce((s, r) => s + r.rating, 0) / ratedRows.length).toFixed(2)
      : '-';

  const kpis: PdfKpiItem[] = [
    { label: 'Jugadores', value: String(rows.length), tone: 'neutral' },
    { label: 'Partidos Jugados', value: String(maxMatches), tone: 'neutral' },
    { label: 'Goles Totales', value: String(totalGoals), tone: 'emerald' },
    { label: 'Asistencias', value: String(totalAssists), tone: 'blue' },
    { label: 'Nota Media', value: avgRating, tone: 'amber' },
  ];
  y = drawPdfKpiStrip(doc, y, kpis);

  const activeCols = STATS_CATALOG_ITEMS.filter(item => config.columns[item.key]);
  const columnDefs: PrunableColumnDef[] = [
    { key: 'number', header: 'Dor.', width: 12, halign: 'center', fontStyle: 'bold' },
    { key: 'name', header: 'Jugador', halign: 'left', fontStyle: 'bold' },
    ...activeCols.map(c => ({
      key: c.key,
      header: c.shortLabel,
      width: c.key === 'yellowCycle' ? 26 : undefined,
      halign: 'center' as const,
    })),
  ];

  const rawRows = rows.map(r => [
    r.number,
    r.name,
    ...activeCols.map(c => formatPerformanceCellValue(r, c.key)),
  ]);

  const pruned = pruneEmptyColumns(columnDefs, rawRows, {
    alwaysKeep: ['number', 'name'],
    tableWidthMm: pageW - PDF_MARGIN_X * 2,
  });

  y = drawSectionBanner(doc, y, 'Tabla de Rendimiento Individual', pageW, PDF_MARGIN_X, {
    rightText: `${pruned.columns.length - 2} métricas activas`,
    variant: 'emerald',
    minContentAfterMm: 22,
    continuationTitle: 'INFORME DE RENDIMIENTO DE PLANTILLA',
    teamName: resolvedTeamName,
  });

  const nameColIdx = pruned.columnIndexByKey.name ?? 1;
  const pillColKeyByIdx = new Map<number, PerformanceColumnKey>();
  pruned.columns.forEach((col, idx) => {
    if (PILL_COLUMN_KEYS.has(col.key as PerformanceColumnKey)) {
      pillColKeyByIdx.set(idx, col.key as PerformanceColumnKey);
    }
  });

  autoTable(doc, {
    startY: y,
    margin: { left: PDF_MARGIN_X, right: PDF_MARGIN_X, top: 16, bottom: PDF_FOOTER_SPACE },
    showHead: 'everyPage',
    ...getCompactTableStyles({
      fontSize: 7.5,
      headFontSize: 7.3,
      cellPadding: { top: 1.5, right: 2.0, bottom: 1.5, left: 2.0 },
    }),
    head: [pruned.head],
    body: pruned.body,
    columnStyles: pruned.columnStyles,
    willDrawPage: (data: any) => {
      if (data.pageNumber > 1) {
        drawPdfContinuationHeader(doc, 'INFORME DE RENDIMIENTO DE PLANTILLA', resolvedTeamName);
      }
    },
    didParseCell: (data: any) => {
      if (data.section === 'head') {
        data.cell.styles.halign = data.column.index === nameColIdx ? 'left' : 'center';
      }
    },
    willDrawCell: (data: any) => {
      if (data.section === 'body' && pillColKeyByIdx.has(data.column.index)) {
        hideCellTextForPill(data);
      }
    },
    didDrawCell: (data: any) => {
      if (data.section !== 'body') return;
      const colKey = pillColKeyByIdx.get(data.column.index);
      if (colKey) {
        const txt = String(data.cell.__pillOriginalText || data.cell.raw || '-');
        drawPdfStatusPill(doc, data.cell, txt, resolvePerformancePillTone(colKey, txt));
      }
    },
  });

  drawPdfFooter(doc, resolvedTeamName);
  doc.save('AM_Manager_Estadisticas.pdf');
}
