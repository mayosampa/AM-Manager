import type jsPDF from 'jspdf';
import type { Player } from '../../../types';
import type { CrestImage } from '../../../shared/services/crestImage';
import { getAvailabilityInfo, isActiveRoster } from '../domain/availability';
import { LINE_GROUPS, getPlayerLine } from '../domain/positions';
import { formatAge, formatBirthDateEsp, isValidBirthDate, NO_DATA } from '../domain/age';
import {
  drawPdfFooter,
  drawPdfHeader,
  preparePdfHeaderAssets,
  sanitizePdfText,
} from '../../../services/pdfHeaderHelper';
import {
  PDF_COLORS,
  PDF_FOOTER_SPACE,
  PDF_MARGIN_X,
  sanitizePdfRow,
  sanitizePdfRows,
} from '../../../services/pdfTheme';

export interface RosterPdfInput {
  teamName: string;
  /** Escudo ya resuelto (PNG base64) o null para omitir escudo. */
  crest: CrestImage | null;
  amLogoDataUrl?: string | null;
  players: Player[];
}

const TOP_MARGIN = 18;
const OTHER_GROUP_LABEL = 'Otros / Sin línea';

const hexToRgb = (hex: string): [number, number, number] => {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
};

/** Dorsal ascendente; el dorsal 0 es válido y los jugadores sin dorsal van al final. */
const compareByNumber = (a: Player, b: Player): number => {
  const na = Number.isFinite(a.number) ? a.number : Number.POSITIVE_INFINITY;
  const nb = Number.isFinite(b.number) ? b.number : Number.POSITIVE_INFINITY;
  return na - nb;
};

const formatBirthCell = (birthDate?: string): string =>
  isValidBirthDate(birthDate) ? `${formatAge(birthDate)}\n${formatBirthDateEsp(birthDate)}` : NO_DATA;

function drawHeader(doc: jsPDF, input: RosterPdfInput): number {
  const activeCount = input.players.filter(Boolean).filter(isActiveRoster).length;
  return drawPdfHeader(doc, {
    teamName: input.teamName || 'CLUB DEPORTIVO',
    teamShield: input.crest?.dataUrl,
    amLogoDataUrl: input.amLogoDataUrl,
    reportTitle: 'PLANTILLA OFICIAL DE TEMPORADA',
    subtitle: `Jugadores en plantilla activa: ${activeCount}`,
  });
}

/** Construye el PDF de la plantilla (solo jugadores activos, todas las líneas, saltos de página por fila). */
export function buildRosterPdf(input: RosterPdfInput, jsPDFClass?: any, autoTableFn?: any): jsPDF {
  const doc = new (jsPDFClass || (window as any).jspdf?.jsPDF || (window as any).jsPDF)('p', 'mm', 'a4');
  const pageHeight = doc.internal.pageSize.getHeight();

  const activePlayers = input.players.filter(Boolean).filter(isActiveRoster);

  const groups: { title: string; players: Player[] }[] = LINE_GROUPS.map(line => ({
    title: line,
    players: activePlayers.filter(p => getPlayerLine(p) === line),
  }));
  groups.push({ title: OTHER_GROUP_LABEL, players: activePlayers.filter(p => getPlayerLine(p) === null) });

  let y = drawHeader(doc, input);

  for (const group of groups) {
    if (group.players.length === 0) continue;
    const sorted = [...group.players].sort(compareByNumber);
    const infos = sorted.map(getAvailabilityInfo);

    if (y + 40 > pageHeight - PDF_FOOTER_SPACE) {
      doc.addPage();
      y = TOP_MARGIN;
    }

    const runAutoTable = autoTableFn || (doc as any).autoTable;
    runAutoTable(doc, {
      startY: y,
      margin: { left: PDF_MARGIN_X, right: PDF_MARGIN_X, top: TOP_MARGIN, bottom: PDF_FOOTER_SPACE },
      theme: 'grid',
      showHead: 'everyPage',
      rowPageBreak: 'avoid',
      styles: {
        font: 'helvetica',
        fontSize: 9.5,
        cellPadding: 2.5,
        lineColor: PDF_COLORS.SLATE_200,
        lineWidth: 0.2,
        textColor: PDF_COLORS.SLATE_900,
        valign: 'middle',
      },
      bodyStyles: {
        fillColor: PDF_COLORS.WHITE,
        textColor: PDF_COLORS.SLATE_900,
      },
      alternateRowStyles: {
        fillColor: PDF_COLORS.SLATE_50,
        textColor: PDF_COLORS.SLATE_900,
      },
      headStyles: {
        fillColor: PDF_COLORS.SLATE_100,
        textColor: PDF_COLORS.SLATE_700,
        fontStyle: 'bold',
      },
      head: [
        [
          {
            content: sanitizePdfText(`${group.title.toUpperCase()} (${sorted.length})`),
            colSpan: 5,
            styles: {
              halign: 'left',
              fillColor: PDF_COLORS.BRAND_EMERALD,
              textColor: PDF_COLORS.WHITE,
              fontSize: 10,
            },
          },
        ],
        sanitizePdfRow(['Dorsal', 'Nombre', 'Posición', 'Edad / Fecha nac.', 'Estado']),
      ],
      body: sanitizePdfRows(
        sorted.map((p, i) => [
          Number.isFinite(p.number) ? String(p.number) : NO_DATA,
          p.name || NO_DATA,
          p.position || NO_DATA,
          formatBirthCell(p.birthDate),
          infos[i].label,
        ])
      ),
      columnStyles: {
        0: { halign: 'center', fontStyle: 'bold', cellWidth: 20 },
        1: { halign: 'left', fontStyle: 'bold' },
        2: { halign: 'center', cellWidth: 26 },
        3: { halign: 'center', cellWidth: 40 },
        4: { halign: 'center', cellWidth: 34 },
      },
      didParseCell: (data: any) => {
        if (data.section === 'head' && data.row.index === 1) {
          data.cell.styles.halign = data.column.index === 1 ? 'left' : 'center';
        }
        if (data.section === 'body' && data.column.index === 1) {
          const p = sorted[data.row.index];
          const photo = p?.photoUrl || p?.avatar;
          if (photo && photo.startsWith('data:image/')) {
            data.cell.styles.cellPadding = { top: 2.5, right: 2.5, bottom: 2.5, left: 11 };
          }
        }
        if (data.section === 'body' && data.column.index === 4) {
          const info = infos[data.row.index];
          if (info) {
            data.cell.styles.fillColor = hexToRgb(info.pdf.background);
            data.cell.styles.textColor = hexToRgb(info.pdf.text);
            data.cell.styles.fontStyle = 'bold';
            data.cell.styles.fontSize = 9;
          }
        }
      },
      didDrawCell: (data: any) => {
        if (data.section === 'body' && data.column.index === 1) {
          const p = sorted[data.row.index];
          const photo = p?.photoUrl || p?.avatar;
          if (photo && photo.startsWith('data:image/')) {
            try {
              const fmt = photo.includes('image/png') ? 'PNG' : 'JPEG';
              const size = Math.min(7, data.cell.height - 2);
              const imgX = data.cell.x + 2;
              const imgY = data.cell.y + (data.cell.height - size) / 2;
              doc.addImage(photo, fmt, imgX, imgY, size, size);
            } catch {
              // ignore invalid image
            }
          }
        }
      },
    });

    const lastTable = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable;
    y = (lastTable?.finalY ?? y) + 7;
  }

  if (activePlayers.length === 0) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(11);
    doc.setTextColor(...PDF_COLORS.SLATE_500);
    doc.text('No hay jugadores activos en la plantilla.', PDF_MARGIN_X, y);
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
