import type { Player } from '../../../types';
import { resolveCrestDataUrl } from '../../../shared/services/crestImage';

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
  const { jsPDF } = await import('jspdf');
  const pdf = new jsPDF('p', 'mm', 'a4');
  const pageW = pdf.internal.pageSize.getWidth();
  const margin = 16;

  let cursorY = 18;

  if (opts.crestUrl) {
    try {
      const crestData = await resolveCrestDataUrl(opts.crestUrl);
      if (crestData) {
        pdf.addImage(crestData, 'PNG', pageW / 2 - 11, cursorY, 22, 22);
        cursorY += 26;
      }
    } catch {
      // ignore crest fallback
    }
  }

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(18);
  pdf.setTextColor(15, 23, 42);
  pdf.text(opts.teamName || 'CLUB DEPORTIVO', pageW / 2, cursorY, { align: 'center' });
  cursorY += 7;

  pdf.setFontSize(11);
  pdf.setTextColor(5, 150, 105);
  pdf.text(`CONVOCATORIA OFICIAL · vs ${opts.rival}`.toUpperCase(), pageW / 2, cursorY, { align: 'center' });
  cursorY += 6;

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(9.5);
  pdf.setTextColor(100, 116, 139);
  pdf.text(`${opts.fecha}  ·  ${opts.hora}  ·  ${opts.campo}`, pageW / 2, cursorY, { align: 'center' });
  cursorY += 6;

  pdf.setDrawColor(226, 232, 240);
  pdf.line(margin, cursorY, pageW - margin, cursorY);
  cursorY += 8;

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(10);
  pdf.setTextColor(15, 23, 42);
  pdf.text(`JUGADORES CONVOCADOS (${opts.players.length})`, margin, cursorY);
  cursorY += 7;

  const colW = (pageW - margin * 2 - 8) / 2;
  opts.players.forEach((p, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = margin + col * (colW + 8);
    const y = cursorY + row * 9;
    pdf.setFillColor(248, 250, 252);
    pdf.setDrawColor(226, 232, 240);
    pdf.roundedRect(x, y - 5, colW, 7.5, 1.5, 1.5, 'FD');
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(9);
    pdf.setTextColor(15, 23, 42);
    pdf.text(`${idx + 1}. ${p.name}`, x + 3, y);
    pdf.setTextColor(5, 150, 105);
    pdf.text(`#${p.number}`, x + colW - 3, y, { align: 'right' });
  });

  pdf.save(`Convocatoria_${opts.teamName || 'Equipo'}.pdf`);
}
