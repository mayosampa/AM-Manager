import type jsPDF from 'jspdf';
import { cacheService } from './cacheService';
import type { Team } from '../types';
import { sanitizeImageSrc } from '../shared/utils/urlSanitizer';
import { PDF_COLORS, PDF_MARGIN_X, sanitizePdfText } from './pdfTheme';

export { sanitizePdfText };

export interface PdfHeaderOptions {
  teamName: string;
  teamShield?: string;
  amLogoDataUrl?: string | null;
  reportTitle: string;
  subtitle?: string;
  dateStr?: string;
  heightMm?: number;
}

export type UnifiedPdfHeaderOptions = PdfHeaderOptions;

const AM_LOGO_CANDIDATES = ['/am-logo.svg', '/am-logo.png', '/logo.png'];
let amLogoPromise: Promise<string | null> | null = null;
let resolvedAmLogoDataUrl: string | null = null;

function formatSpanishDate(date = new Date()): string {
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

/**
 * Rasteriza una URL o DataURL a PNG cuadrado transparente (256x256) manteniendo
 * `object-contain` proporcional sin deformar el escudo ni el logo.
 */
function rasterizeSquarePng(src: string, size = 256): Promise<string | null> {
  return new Promise<string | null>(resolve => {
    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      const timer = setTimeout(() => resolve(null), 5000);
      img.onload = () => {
        clearTimeout(timer);
        try {
          const canvas = document.createElement('canvas');
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(null);
            return;
          }
          const natW = img.naturalWidth || img.width || size;
          const natH = img.naturalHeight || img.height || size;
          const scale = Math.min(size / natW, size / natH);
          const drawW = natW * scale;
          const drawH = natH * scale;
          ctx.clearRect(0, 0, size, size);
          ctx.drawImage(img, (size - drawW) / 2, (size - drawH) / 2, drawW, drawH);
          resolve(canvas.toDataURL('image/png'));
        } catch {
          resolve(null);
        }
      };
      img.onerror = () => {
        clearTimeout(timer);
        resolve(null);
      };
      img.src = src;
    } catch {
      resolve(null);
    }
  });
}

/**
 * Carga y cachea en memoria el logo oficial de AM Manager rasterizado en PNG de alta resolución (256x256).
 */
export function loadAmLogoDataUrl(): Promise<string | null> {
  if (resolvedAmLogoDataUrl) return Promise.resolve(resolvedAmLogoDataUrl);
  if (!amLogoPromise) {
    amLogoPromise = (async () => {
      for (const candidate of AM_LOGO_CANDIDATES) {
        const png = await rasterizeSquarePng(candidate, 256);
        if (png) {
          resolvedAmLogoDataUrl = png;
          return png;
        }
      }
      amLogoPromise = null;
      return null;
    })();
  }
  return amLogoPromise;
}

/**
 * Busca el escudo configurado para el equipo en la caché local (SettingsScreen -> crestUrl)
 * si no se ha pasado explícitamente en `teamShield`.
 */
export function getCachedTeamShield(teamName?: string, explicitShield?: string): string | undefined {
  if (explicitShield && explicitShield.trim()) return explicitShield.trim();
  try {
    const teams = cacheService.get<Team[]>('teams', []);
    const matched =
      (teamName ? teams.find(t => t.name.toLowerCase() === teamName.toLowerCase()) : undefined) ||
      teams[0];
    if (matched) {
      const settings = cacheService.get<{ crestUrl?: string } | null>(
        `app_state_settings_${matched.id}`,
        null
      );
      if (settings?.crestUrl && settings.crestUrl.trim()) return settings.crestUrl.trim();
      const anyTeam = matched as Team & { shield?: string; crestUrl?: string };
      if (anyTeam.crestUrl) return anyTeam.crestUrl;
      if (anyTeam.shield) return anyTeam.shield;
    }
  } catch {
    // ignore storage errors
  }
  return undefined;
}

/**
 * Convierte el escudo configurado del club a DataURL PNG cuadrado (`object-contain`).
 * Si el equipo no tiene escudo configurado, devuelve `undefined` para evitar duplicar el logo de AM Manager.
 */
export async function resolveShieldDataUrl(
  teamShield?: string,
  teamName?: string
): Promise<string | undefined> {
  const source = sanitizeImageSrc(getCachedTeamShield(teamName, teamShield));
  if (!source) return undefined;
  const png = await rasterizeSquarePng(source, 256);
  if (png) return png;
  if (source.startsWith('data:image/png') || source.startsWith('data:image/jpeg')) {
    return source;
  }
  return undefined;
}

/**
 * Resuelve en paralelo el escudo del club (si existe) y el logo oficial de AM Manager
 * listos para inyectarse en `drawPdfHeader`.
 */
export async function preparePdfHeaderAssets(
  teamShield?: string,
  teamName?: string
): Promise<{ teamShield?: string; amLogoDataUrl: string | null }> {
  const [shield, amLogo] = await Promise.all([
    resolveShieldDataUrl(teamShield, teamName),
    loadAmLogoDataUrl(),
  ]);
  return { teamShield: shield, amLogoDataUrl: amLogo };
}

/**
 * Dibuja la cabecera editorial clara unificada de AM Manager:
 * - Franja superior esmeralda (#059669) de 2.2 mm + fondo SLATE_50 (#F8FAFC) + borde inferior SLATE_200.
 * - Izquierda: Escudo del club (si configurado) + tipo de informe + nombre equipo + subtítulo.
 * - Derecha: Logo oficial de AM Manager (o fallback vectorial limpio) + texto AM MANAGER + fecha DD/MM/YYYY.
 */
export function drawPdfHeader(doc: jsPDF, options: PdfHeaderOptions): number {
  const pageWidth = doc.internal.pageSize.getWidth();
  const headerH = options.heightMm ?? 29;
  const accentH = 2.2;

  // Fondo editorial claro
  doc.setFillColor(...PDF_COLORS.SLATE_50);
  doc.rect(0, 0, pageWidth, headerH, 'F');

  // Franja superior de acento esmeralda (#059669)
  doc.setFillColor(...PDF_COLORS.BRAND_EMERALD);
  doc.rect(0, 0, pageWidth, accentH, 'F');

  // Borde inferior sólido SLATE_200
  doc.setFillColor(...PDF_COLORS.SLATE_200);
  doc.rect(0, headerH - 0.4, pageWidth, 0.4, 'F');

  // Bloque derecho: Logo oficial de AM Manager + AM MANAGER + fecha DD/MM/YYYY
  const rightX = pageWidth - PDF_MARGIN_X;
  const dateLabel = sanitizePdfText(options.dateStr || formatSpanishDate());
  const amLogo = options.amLogoDataUrl !== undefined ? options.amLogoDataUrl : resolvedAmLogoDataUrl;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  const brandTextW = doc.getTextWidth('AM MANAGER');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  const dateTextW = doc.getTextWidth(dateLabel);
  const rightTextBlockW = Math.max(brandTextW, dateTextW, 20);

  const logoSize = 10.5;
  const logoX = rightX - rightTextBlockW - logoSize - 3;
  const logoY = accentH + (headerH - accentH - 0.4 - logoSize) / 2;

  let logoDrawn = false;
  if (amLogo && amLogo.startsWith('data:image/')) {
    try {
      doc.addImage(amLogo, 'PNG', logoX, logoY, logoSize, logoSize);
      logoDrawn = true;
    } catch {
      logoDrawn = false;
    }
  }

  if (!logoDrawn) {
    doc.setFillColor(...PDF_COLORS.WHITE);
    doc.setDrawColor(...PDF_COLORS.SLATE_200);
    doc.setLineWidth(0.35);
    doc.roundedRect(logoX, logoY, logoSize, logoSize, 2, 2, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...PDF_COLORS.BRAND_EMERALD);
    doc.text('AM', logoX + logoSize / 2, logoY + logoSize / 2 + 1.2, { align: 'center' });
  }

  const rightTextCenterY = accentH + (headerH - accentH - 0.4) / 2;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...PDF_COLORS.SLATE_900);
  doc.text('AM MANAGER', rightX, rightTextCenterY - 0.8, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...PDF_COLORS.SLATE_500);
  doc.text(dateLabel, rightX, rightTextCenterY + 3.8, { align: 'right' });

  // Bloque izquierdo: Escudo del club (si configurado) + títulos
  const explicitShield = options.teamShield?.startsWith('data:image/') ? options.teamShield : undefined;
  let textX = PDF_MARGIN_X;

  if (explicitShield) {
    const boxSize = 17;
    const boxX = PDF_MARGIN_X;
    const boxY = accentH + (headerH - accentH - 0.4 - boxSize) / 2;

    doc.setFillColor(...PDF_COLORS.WHITE);
    doc.setDrawColor(...PDF_COLORS.SLATE_200);
    doc.setLineWidth(0.35);
    doc.roundedRect(boxX, boxY, boxSize, boxSize, 2.2, 2.2, 'FD');

    try {
      const fmt = explicitShield.includes('image/jpeg') || explicitShield.includes('image/jpg') ? 'JPEG' : 'PNG';
      const pad = 1.3;
      doc.addImage(explicitShield, fmt, boxX + pad, boxY + pad, boxSize - pad * 2, boxSize - pad * 2);
      textX = boxX + boxSize + 4.5;
    } catch {
      // ignore invalid crest
    }
  }

  const maxLeftWidth = Math.max(60, logoX - textX - 5);

  const cleanReportTitle = sanitizePdfText(options.reportTitle || 'INFORME OFICIAL').toUpperCase();
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(...PDF_COLORS.BRAND_EMERALD);
  const titleLines = doc.splitTextToSize(cleanReportTitle, maxLeftWidth);
  doc.text(titleLines[0] || cleanReportTitle, textX, accentH + 6.4);

  const cleanTeamName = sanitizePdfText(options.teamName || 'Equipo').toUpperCase();
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13.5);
  doc.setTextColor(...PDF_COLORS.SLATE_900);
  const teamLines = doc.splitTextToSize(cleanTeamName, maxLeftWidth);
  doc.text(teamLines[0] || cleanTeamName, textX, accentH + 13.4);

  if (options.subtitle) {
    const cleanSub = sanitizePdfText(options.subtitle);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...PDF_COLORS.SLATE_500);
    const subLines = doc.splitTextToSize(cleanSub, maxLeftWidth);
    doc.text(subLines[0] || cleanSub, textX, accentH + 19.4);
  }

  return headerH + 6;
}

export const drawUnifiedPdfHeader = drawPdfHeader;

/**
 * Dibuja una cabecera compacta editorial clara en páginas de continuación (página 2+).
 */
export function drawPdfContinuationHeader(doc: jsPDF, title: string, teamName?: string): number {
  const pageWidth = doc.internal.pageSize.getWidth();
  const h = 13;

  doc.setFillColor(...PDF_COLORS.SLATE_50);
  doc.rect(0, 0, pageWidth, h, 'F');
  doc.setFillColor(...PDF_COLORS.BRAND_EMERALD);
  doc.rect(0, 0, pageWidth, 1.5, 'F');
  doc.setFillColor(...PDF_COLORS.SLATE_200);
  doc.rect(0, h - 0.3, pageWidth, 0.3, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...PDF_COLORS.SLATE_700);
  const leftLabel = sanitizePdfText(teamName ? `${title} · ${teamName}` : title);
  doc.text(leftLabel, PDF_MARGIN_X, 8.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(...PDF_COLORS.BRAND_EMERALD);
  doc.text('AM MANAGER', pageWidth - PDF_MARGIN_X, 8.5, { align: 'right' });

  return h + 5;
}

/**
 * Dibuja el pie de página editorial unificado en todas las páginas del documento.
 */
export function drawPdfFooter(doc: jsPDF, teamName?: string): void {
  const totalPages = doc.getNumberOfPages();
  const cleanTeam = sanitizePdfText(teamName || '').trim();
  const leftText = cleanTeam
    ? sanitizePdfText(`AM Manager · ammanager.es  |  ${cleanTeam}`)
    : sanitizePdfText('AM Manager · ammanager.es');

  for (let page = 1; page <= totalPages; page++) {
    doc.setPage(page);
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();

    doc.setDrawColor(...PDF_COLORS.SLATE_200);
    doc.setLineWidth(0.3);
    doc.line(PDF_MARGIN_X, pageH - 11, pageW - PDF_MARGIN_X, pageH - 11);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...PDF_COLORS.SLATE_500);
    doc.text(leftText, PDF_MARGIN_X, pageH - 6.5);
    doc.text(`Página ${page} de ${totalPages}`, pageW - PDF_MARGIN_X, pageH - 6.5, { align: 'right' });
  }
}
