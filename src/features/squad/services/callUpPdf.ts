import type { Player } from '../../../types';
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
  type PdfPillTone,
  type PrunableColumnDef,
} from '../../../services/pdfTheme';

export interface CallUpPdfOptions {
  teamName: string;
  crestUrl?: string;
  rival: string;
  fecha: string;
  hora: string;
  campo: string;
  players: Player[];
  unavailableCount?: number;
  warnedPlayerIds?: string[];
  notesByPlayerId?: Record<string, string>;
}

const isJuvenilPlayer = (p: Player): boolean =>
  Boolean(p.originOrLicense && /juvenil|\bjuv\b|filial/i.test(p.originOrLicense));

const CALLUP_COLUMNS: PrunableColumnDef[] = [
  { key: 'order', header: 'Nº', width: 12, halign: 'center' },
  { key: 'number', header: 'Dorsal', width: 16, halign: 'center', fontStyle: 'bold' },
  { key: 'name', header: 'Jugador', halign: 'left', fontStyle: 'bold' },
  { key: 'position', header: 'Posición', width: 24, halign: 'center' },
  { key: 'license', header: 'Ficha', width: 20, halign: 'center' },
  { key: 'status', header: 'Estado', width: 28, halign: 'center' },
  { key: 'notes', header: 'Notas / Rol', width: 40, halign: 'left' },
];

export async function downloadCallUpPdf(opts: CallUpPdfOptions): Promise<void> {
  const [{ default: jsPDF }, autoTableModule, assets] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
    preparePdfHeaderAssets(opts.crestUrl, opts.teamName),
  ]);
  const autoTable = (autoTableModule as any).default || autoTableModule;

  const pdf = new jsPDF('p', 'mm', 'a4');
  const pageW = pdf.internal.pageSize.getWidth();
  const teamLabel = opts.teamName || 'CLUB DEPORTIVO';
  const warnedSet = new Set(opts.warnedPlayerIds || []);

  let y = drawPdfHeader(pdf, {
    teamName: teamLabel,
    teamShield: assets.teamShield,
    amLogoDataUrl: assets.amLogoDataUrl,
    reportTitle: 'CONVOCATORIA OFICIAL DE PARTIDO',
    subtitle: `vs ${opts.rival}`,
    dateStr: opts.fecha && opts.fecha !== 'Por determinar' ? opts.fecha : undefined,
    heightMm: 25,
  });

  const dateTimeStr =
    opts.hora && opts.hora !== 'Por determinar' ? `${opts.fecha} · ${opts.hora}` : opts.fecha || 'Por definir';
  const kpis: PdfKpiItem[] = [
    { label: 'Convocados', value: `${opts.players.length} jug.`, tone: 'emerald' },
    { label: 'Fecha y Hora', value: dateTimeStr, tone: 'neutral' },
    { label: 'Escenario / Campo', value: opts.campo || 'Por definir', tone: 'neutral' },
    {
      label: 'Bajas / No disp.',
      value: opts.unavailableCount !== undefined ? String(opts.unavailableCount) : '0',
      tone: (opts.unavailableCount || 0) > 0 ? 'amber' : 'neutral',
    },
  ];
  y = drawPdfKpiStrip(pdf, y, kpis);

  y = drawSectionBanner(pdf, y, `Lista Oficial de Citados`, pageW, PDF_MARGIN_X, {
    rightText: `${opts.players.length} jugadores`,
    variant: 'emerald',
    minContentAfterMm: 20,
    continuationTitle: `CONVOCATORIA · VS ${opts.rival.toUpperCase()}`,
    teamName: teamLabel,
  });

  const sortedPlayers = [...opts.players].sort((a, b) => (a.number ?? 999) - (b.number ?? 999));
  const rawRows = sortedPlayers.map((p, idx) => {
    const isJuv = isJuvenilPlayer(p);
    const badgeStatus = p.isSuspended
      ? 'Sancionado'
      : warnedSet.has(p.id)
        ? 'Apercibido'
        : 'Citado';
    const note = opts.notesByPlayerId?.[p.id] || (p.isCaptain ? 'Capitán' : '-');
    return [
      idx + 1,
      Number.isFinite(p.number) ? `#${p.number}` : '-',
      p.name,
      p.position || '-',
      isJuv ? 'JUV' : '-',
      badgeStatus,
      note,
    ];
  });

  const pruned = pruneEmptyColumns(CALLUP_COLUMNS, rawRows, {
    alwaysKeep: ['order', 'number', 'name', 'position', 'status'],
    tableWidthMm: pageW - PDF_MARGIN_X * 2,
  });

  const licenseColIdx = pruned.columnIndexByKey.license;
  const statusColIdx = pruned.columnIndexByKey.status;
  const nameColIdx = pruned.columnIndexByKey.name ?? 2;
  const compact = getCompactTableStyles({
    variant: 'subtle',
    fontSize: 8.2,
    headFontSize: 7.7,
    cellPadding: { top: 1.6, right: 2.4, bottom: 1.6, left: 2.4 },
    headCellPadding: { top: 1.8, right: 2.4, bottom: 1.8, left: 2.4 },
  });

  autoTable(pdf, {
    startY: y,
    margin: { left: PDF_MARGIN_X, right: PDF_MARGIN_X, top: 16, bottom: PDF_FOOTER_SPACE },
    showHead: 'everyPage',
    ...compact,
    head: [pruned.head],
    body: pruned.body,
    columnStyles: pruned.columnStyles,
    willDrawPage: (data: any) => {
      if (data.pageNumber > 1) {
        drawPdfContinuationHeader(pdf, `CONVOCATORIA · VS ${opts.rival.toUpperCase()}`, teamLabel);
      }
    },
    didParseCell: (data: any) => {
      if (data.section === 'head') {
        data.cell.styles.halign = data.column.index === nameColIdx ? 'left' : 'center';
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
      if (data.column.index === statusColIdx) {
        const txt = String(data.cell.__pillOriginalText || data.cell.raw || 'Citado');
        const tone: PdfPillTone = txt === 'Sancionado' ? 'rose' : txt === 'Apercibido' ? 'amber' : 'emerald';
        drawPdfStatusPill(pdf, data.cell, txt, tone);
      } else if (licenseColIdx !== undefined && data.column.index === licenseColIdx) {
        const txt = String(data.cell.__pillOriginalText || data.cell.raw || '-');
        drawPdfStatusPill(pdf, data.cell, txt, txt === 'JUV' ? 'blue' : 'slate');
      }
    },
  });

  drawPdfFooter(pdf, teamLabel);
  const safeName = (opts.teamName || 'Equipo').replace(/[\\/:*?"<>|]+/g, '').trim().replace(/\s+/g, '_') || 'Equipo';
  pdf.save(`Convocatoria_${safeName}.pdf`);
}
