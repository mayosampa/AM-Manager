import type { Player } from '../../../types';
import {
  drawPdfFooter,
  drawPdfHeader,
  preparePdfHeaderAssets,
  sanitizePdfText,
} from '../../../services/pdfHeaderHelper';
import { PDF_COLORS, PDF_FOOTER_SPACE, PDF_MARGIN_X } from '../../../services/pdfTheme';

export interface CallUpPdfOptions {
  teamName: string;
  crestUrl?: string;
  rival: string;
  fecha: string;
  hora: string;
  campo: string;
  players: Player[];
}

export async function downloadCallUpPdf(opts: CallUpPdfOptions): Promise<void> {
  const [{ jsPDF }, assets] = await Promise.all([
    import('jspdf'),
    preparePdfHeaderAssets(opts.crestUrl, opts.teamName),
  ]);

  const pdf = new jsPDF('p', 'mm', 'a4');
  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();
  const teamLabel = opts.teamName || 'CLUB DEPORTIVO';

  let cursorY = drawPdfHeader(pdf, {
    teamName: teamLabel,
    teamShield: assets.teamShield,
    amLogoDataUrl: assets.amLogoDataUrl,
    reportTitle: 'CONVOCATORIA OFICIAL',
    subtitle: `vs ${opts.rival} · ${opts.fecha} · ${opts.hora} · ${opts.campo}`,
  });

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(10);
  pdf.setTextColor(...PDF_COLORS.SLATE_900);
  pdf.text(sanitizePdfText(`JUGADORES CONVOCADOS (${opts.players.length})`), PDF_MARGIN_X, cursorY);
  cursorY += 7;

  const colW = (pageW - PDF_MARGIN_X * 2 - 8) / 2;
  const rowHeight = 9.5;
  let rowIndex = 0;

  opts.players.forEach((p, idx) => {
    const col = idx % 2;
    if (col === 0 && idx > 0) rowIndex += 1;

    let y = cursorY + rowIndex * rowHeight;
    if (col === 0 && y + 6 > pageH - PDF_FOOTER_SPACE) {
      pdf.addPage();
      cursorY = 18;
      rowIndex = 0;
      y = cursorY;
    }

    const x = PDF_MARGIN_X + col * (colW + 8);
    pdf.setFillColor(...PDF_COLORS.SLATE_50);
    pdf.setDrawColor(...PDF_COLORS.SLATE_200);
    pdf.setLineWidth(0.25);
    pdf.roundedRect(x, y - 5.2, colW, 7.8, 1.5, 1.5, 'FD');

    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(9);
    pdf.setTextColor(...PDF_COLORS.SLATE_900);
    const posStr = p.position ? ` (${p.position})` : '';
    pdf.text(sanitizePdfText(`${idx + 1}. ${p.name}${posStr}`), x + 3, y);

    pdf.setTextColor(...PDF_COLORS.BRAND_EMERALD);
    pdf.text(`#${p.number ?? '-'}`, x + colW - 3, y, { align: 'right' });
  });

  drawPdfFooter(pdf, teamLabel);
  const safeName = (opts.teamName || 'Equipo').replace(/[\\/:*?"<>|]+/g, '').trim().replace(/\s+/g, '_') || 'Equipo';
  pdf.save(`Convocatoria_${safeName}.pdf`);
}
