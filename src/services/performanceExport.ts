import { Team } from '../types';
import { drawPdfFooter, drawPdfHeader, preparePdfHeaderAssets } from './pdfHeaderHelper';
import {
  PDF_FOOTER_SPACE,
  PDF_MARGIN_X,
  getPrimaryTableStyles,
  sanitizePdfRow,
  sanitizePdfRows,
} from './pdfTheme';
import { cacheService } from './cacheService';
import {
  formatPerformanceCellValue,
  STATS_CATALOG_ITEMS,
  type EnrichedPlayerPerformanceRow,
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
  const doc = new jsPDF({ orientation: 'landscape' });

  const resolvedTeamName =
    teamName || cacheService.get<Team[]>('teams', [])[0]?.name || 'Plantilla Oficial';
  const assets = await preparePdfHeaderAssets(teamShield, resolvedTeamName);

  const startY = drawPdfHeader(doc, {
    teamName: resolvedTeamName,
    teamShield: assets.teamShield,
    amLogoDataUrl: assets.amLogoDataUrl,
    reportTitle: 'INFORME DE RENDIMIENTO DE PLANTILLA',
    subtitle: `Jugadores evaluados: ${rows.length} · Columnas configuradas: ${
      STATS_CATALOG_ITEMS.filter(c => config.columns[c.key]).length
    }`,
  });

  const activeCols = STATS_CATALOG_ITEMS.filter(item => config.columns[item.key]);
  const headRow = ['Dor.', 'Jugador', ...activeCols.map(c => c.shortLabel)];
  const tableData = rows.map(r => [
    r.number,
    r.name,
    ...activeCols.map(c => formatPerformanceCellValue(r, c.key)),
  ]);

  autoTable(doc, {
    startY,
    margin: { left: PDF_MARGIN_X, right: PDF_MARGIN_X, bottom: PDF_FOOTER_SPACE },
    head: [sanitizePdfRow(headRow)],
    body: sanitizePdfRows(tableData),
    ...getPrimaryTableStyles({ fontSize: 7.5, cellPadding: 2.2 }),
  });

  drawPdfFooter(doc, resolvedTeamName);
  doc.save('AM_Manager_Estadisticas.pdf');
}
