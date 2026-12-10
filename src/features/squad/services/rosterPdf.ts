import type jsPDF from 'jspdf';
import type { Player } from '../../../types';
import type { CrestImage } from '../../../shared/services/crestImage';
import { getAvailabilityInfo, isActiveRoster, type AvailabilityState } from '../domain/availability';
import { LINE_GROUPS, getPlayerLine } from '../domain/positions';
import { formatAge, formatBirthDateEsp, isValidBirthDate, NO_DATA } from '../domain/age';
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
  PDF_COLORS,
  PDF_FOOTER_SPACE,
  PDF_MARGIN_X,
  getCompactTableStyles,
  pruneEmptyColumns,
  type PdfPillTone,
  type PrunableColumnDef,
} from '../../../services/pdfTheme';

export interface RosterPdfInput {
  teamName: string;
  /** Escudo ya resuelto (PNG base64) o null para omitir escudo. */
  crest: CrestImage | null;
  amLogoDataUrl?: string | null;
  players: Player[];
}

const OTHER_GROUP_LABEL = 'Otros / Sin línea';

const compareByNumber = (a: Player, b: Player): number => {
  const na = Number.isFinite(a.number) ? a.number : Number.POSITIVE_INFINITY;
  const nb = Number.isFinite(b.number) ? b.number : Number.POSITIVE_INFINITY;
  return na - nb;
};

const isJuvenilLicense = (p: Player): boolean =>
  Boolean(p.originOrLicense && /juvenil|\bjuv\b|filial/i.test(p.originOrLicense));

const formatLicenseCell = (p: Player): string => {
  if (isJuvenilLicense(p)) return 'JUV';
  const raw = (p.originOrLicense || '').trim();
  return raw || '-';
};

const formatBirthCell = (birthDate?: string): string =>
  isValidBirthDate(birthDate) ? `${formatAge(birthDate)} (${formatBirthDateEsp(birthDate)})` : '-';

const STATUS_PILL_TONE: Record<AvailabilityState, PdfPillTone> = {
  available: 'emerald',
  injured: 'amber',
  suspended: 'rose',
  unavailable: 'slate',
  archived: 'slate',
};

const ROSTER_COLUMNS: PrunableColumnDef[] = [
  { key: 'number', header: 'Dorsal', width: 16, halign: 'center', fontStyle: 'bold' },
  { key: 'name', header: 'Nombre', halign: 'left', fontStyle: 'bold' },
  { key: 'position', header: 'Posición', width: 22, halign: 'center' },
  { key: 'license', header: 'Ficha', width: 20, halign: 'center' },
  { key: 'birthDate', header: 'Edad / F. Nac.', width: 38, halign: 'center' },
  { key: 'status', header: 'Estado', width: 29, halign: 'center' },
];

/** Construye el PDF de la plantilla (solo jugadores activos, 1 sola hoja A4 para ~25 jugadores). */
export function buildRosterPdf(input: RosterPdfInput, jsPDFClass?: any, autoTableFn?: any): jsPDF {
  const doc = new (jsPDFClass || (window as any).jspdf?.jsPDF || (window as any).jsPDF)('p', 'mm', 'a4');
  const pageWidth = doc.internal.pageSize.getWidth();
  const activePlayers = input.players.filter(Boolean).filter(isActiveRoster);

  const states = activePlayers.map(getAvailabilityInfo);
  const availCount = states.filter(s => s.state === 'available').length;
  const injuredCount = states.filter(s => s.state === 'injured').length;
  const unavailCount = states.filter(s => s.state === 'unavailable').length;
  const suspendedCount = states.filter(s => s.state === 'suspended').length;
  const juvenilesCount = activePlayers.filter(isJuvenilLicense).length;

  let y = drawPdfHeader(doc, {
    teamName: input.teamName || 'CLUB DEPORTIVO',
    teamShield: input.crest?.dataUrl,
    amLogoDataUrl: input.amLogoDataUrl,
    reportTitle: 'PLANTILLA OFICIAL DE TEMPORADA',
    subtitle: `${activePlayers.length} jugadores en plantilla activa`,
    heightMm: 25,
  });

  const kpis: PdfKpiItem[] = [
    { label: 'Plantilla', value: String(activePlayers.length), tone: 'neutral' },
    { label: 'Disponibles', value: String(availCount), tone: 'emerald' },
    { label: 'Lesionados', value: String(injuredCount), tone: injuredCount > 0 ? 'amber' : 'neutral' },
    { label: 'No disponibles', value: String(unavailCount), tone: 'neutral' },
    { label: 'Sancionados', value: String(suspendedCount), tone: suspendedCount > 0 ? 'rose' : 'neutral' },
  ];
  if (juvenilesCount > 0) {
    kpis.push({ label: 'Juveniles', value: String(juvenilesCount), tone: 'blue' });
  }
  y = drawPdfKpiStrip(doc, y, kpis);

  // Poda global consistente en toda la plantilla (ej. oculta Edad o Ficha si nadie tiene dato)
  const hasAnyJuvenilOrLicense = activePlayers.some(p => isJuvenilLicense(p) || Boolean((p.originOrLicense || '').trim()));
  const globalRawRows = activePlayers.map((p, idx) => [
    Number.isFinite(p.number) ? String(p.number) : NO_DATA,
    p.name || NO_DATA,
    p.position || NO_DATA,
    hasAnyJuvenilOrLicense ? formatLicenseCell(p) : '-',
    formatBirthCell(p.birthDate),
    states[idx].label,
  ]);
  const globalSchema = pruneEmptyColumns(ROSTER_COLUMNS, globalRawRows, {
    alwaysKeep: ['number', 'name', 'position', 'status'],
    tableWidthMm: pageWidth - PDF_MARGIN_X * 2,
  });
  const keptIndices = globalSchema.keptIndices;
  const nameColIdx = globalSchema.columnIndexByKey.name ?? 1;
  const licenseColIdx = globalSchema.columnIndexByKey.license;
  const statusColIdx = globalSchema.columnIndexByKey.status;

  const groups: { title: string; players: Player[] }[] = LINE_GROUPS.map(line => ({
    title: line,
    players: activePlayers.filter(p => getPlayerLine(p) === line),
  }));
  groups.push({ title: OTHER_GROUP_LABEL, players: activePlayers.filter(p => getPlayerLine(p) === null) });

  const compactStyles = getCompactTableStyles({
    variant: 'subtle',
    fontSize: 8.0,
    headFontSize: 7.5,
    cellPadding: { top: 1.4, right: 2.2, bottom: 1.4, left: 2.2 },
    headCellPadding: { top: 1.5, right: 2.2, bottom: 1.5, left: 2.2 },
  });

  for (const group of groups) {
    if (group.players.length === 0) continue;
    const sorted = [...group.players].sort(compareByNumber);
    const infos = sorted.map(getAvailabilityInfo);

    y = drawSectionBanner(doc, y, group.title, pageWidth, PDF_MARGIN_X, {
      rightText: `${sorted.length} ${sorted.length === 1 ? 'jugador' : 'jugadores'}`,
      variant: 'emerald',
      minContentAfterMm: 16,
      continuationTitle: 'PLANTILLA OFICIAL DE TEMPORADA',
      teamName: input.teamName,
    });

    const fullGroupRows = sorted.map((p, i) => [
      Number.isFinite(p.number) ? String(p.number) : NO_DATA,
      p.name || NO_DATA,
      p.position || NO_DATA,
      hasAnyJuvenilOrLicense ? formatLicenseCell(p) : '-',
      formatBirthCell(p.birthDate),
      infos[i].label,
    ]);
    const prunedGroup = pruneEmptyColumns(
      ROSTER_COLUMNS.filter((_, idx) => keptIndices.includes(idx)),
      fullGroupRows.map(r => keptIndices.map(idx => r[idx])),
      { alwaysKeep: globalSchema.columns.map(c => c.key), tableWidthMm: pageWidth - PDF_MARGIN_X * 2 }
    );

    const runAutoTable = autoTableFn || (doc as any).autoTable;
    runAutoTable(doc, {
      startY: y,
      margin: { left: PDF_MARGIN_X, right: PDF_MARGIN_X, top: 16, bottom: PDF_FOOTER_SPACE },
      showHead: 'everyPage',
      ...compactStyles,
      head: [prunedGroup.head],
      body: prunedGroup.body,
      columnStyles: prunedGroup.columnStyles,
      willDrawPage: (data: any) => {
        if (data.pageNumber > 1) {
          drawPdfContinuationHeader(doc, 'PLANTILLA OFICIAL DE TEMPORADA', input.teamName);
        }
      },
      didParseCell: (data: any) => {
        if (data.section === 'head') {
          data.cell.styles.halign = data.column.index === nameColIdx ? 'left' : 'center';
        }
        if (data.section === 'body' && data.column.index === nameColIdx) {
          const photo = sorted[data.row.index]?.photoUrl || sorted[data.row.index]?.avatar;
          if (photo && photo.startsWith('data:image/')) {
            data.cell.styles.cellPadding = { top: 1.4, right: 2.2, bottom: 1.4, left: 9.5 };
          }
        }
      },
      willDrawCell: (data: any) => {
        if (data.section !== 'body') return;
        if (data.column.index === statusColIdx || (licenseColIdx !== undefined && data.column.index === licenseColIdx)) {
          hideCellTextForPill(data);
        }
      },
      didDrawCell: (data: any) => {
        if (data.section !== 'body') return;
        if (data.column.index === nameColIdx) {
          const photo = sorted[data.row.index]?.photoUrl || sorted[data.row.index]?.avatar;
          if (photo && photo.startsWith('data:image/')) {
            try {
              const fmt = photo.includes('image/png') ? 'PNG' : 'JPEG';
              const size = Math.min(5.2, data.cell.height - 1.4);
              doc.addImage(photo, fmt, data.cell.x + 2, data.cell.y + (data.cell.height - size) / 2, size, size);
            } catch { /* ignore */ }
          }
        } else if (data.column.index === statusColIdx) {
          const info = infos[data.row.index];
          drawPdfStatusPill(doc, data.cell, info?.label || '-', STATUS_PILL_TONE[info?.state || 'available']);
        } else if (licenseColIdx !== undefined && data.column.index === licenseColIdx) {
          const p = sorted[data.row.index];
          const txt = formatLicenseCell(p);
          drawPdfStatusPill(doc, data.cell, txt, isJuvenilLicense(p) ? 'blue' : 'slate');
        }
      },
    });

    const lastTable = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable;
    y = (lastTable?.finalY ?? y) + 4;
  }

  if (activePlayers.length === 0) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(10);
    doc.setTextColor(...PDF_COLORS.SLATE_500);
    doc.text('No hay jugadores activos en la plantilla.', PDF_MARGIN_X, y + 4);
  }

  drawPdfFooter(doc, input.teamName);
  return doc;
}

/** Genera y descarga el PDF de plantilla. */
export async function downloadRosterPdf(input: RosterPdfInput): Promise<void> {
  const [{ default: jsPDF }, autoTableModule, assets] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
    preparePdfHeaderAssets(input.crest?.dataUrl, input.teamName),
  ]);
  const autoTable = (autoTableModule as any).default || autoTableModule;

  const doc = buildRosterPdf(
    {
      ...input,
      crest: input.crest || (assets.teamShield ? { dataUrl: assets.teamShield, width: 256, height: 256 } : null),
      amLogoDataUrl: assets.amLogoDataUrl,
    },
    jsPDF,
    autoTable
  );
  const safeName = (input.teamName || 'Equipo').replace(/[\\/:*?"<>|]+/g, '').trim().replace(/\s+/g, '_') || 'Equipo';
  doc.save(`Plantilla_${safeName}.pdf`);
}
