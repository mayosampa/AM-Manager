/**
 * Sistema de Diseño Editorial Único para todos los PDFs de AM Manager.
 * Paleta clara coherente con la aplicación (#F8FAFC / #FFFFFF / #E2E8F0 / #059669),
 * presets de autoTable y saneamiento tipográfico seguro para fuentes WinAnsi de jsPDF.
 */

export type PdfRgb = [number, number, number];

export const PDF_COLORS = {
  BRAND_EMERALD: [5, 150, 105] as PdfRgb,        // #059669
  BRAND_EMERALD_SOFT: [236, 253, 245] as PdfRgb, // #ECFDF5
  BRAND_EMERALD_DARK: [4, 120, 87] as PdfRgb,    // #047857
  SLATE_900: [15, 23, 42] as PdfRgb,             // #0F172A (solo texto, nunca fondos de cabecera)
  SLATE_700: [51, 65, 85] as PdfRgb,             // #334155
  SLATE_500: [100, 116, 139] as PdfRgb,          // #64748B
  SLATE_200: [226, 232, 240] as PdfRgb,          // #E2E8F0
  SLATE_100: [241, 245, 249] as PdfRgb,          // #F1F5F9
  SLATE_50: [248, 250, 252] as PdfRgb,           // #F8FAFC
  WHITE: [255, 255, 255] as PdfRgb,              // #FFFFFF
  SUCCESS: [5, 150, 105] as PdfRgb,              // #059669
  WARNING: [217, 119, 6] as PdfRgb,              // #D97706
  WARNING_SOFT: [255, 251, 235] as PdfRgb,       // #FFFBEB
  DANGER: [220, 38, 38] as PdfRgb,               // #DC2626
  DANGER_SOFT: [254, 242, 242] as PdfRgb,        // #FEF2F2
} as const;

export const PDF_MARGIN_X = 12;
export const PDF_FOOTER_SPACE = 15;

/**
 * Sanea cualquier cadena antes de pasarla a jsPDF (fuente helvetica / WinAnsi)
 * evitando corrupción de kerning por símbolos griegos (Δ), flechas o emojis.
 */
export function sanitizePdfText(input: unknown): string {
  if (input === null || input === undefined) return '';
  let str = String(input);

  str = str
    .replace(/Δ\s*pts/gi, 'Var. pts')
    .replace(/Δ/g, 'Var.')
    .replace(/≥/g, '>=')
    .replace(/≤/g, '<=')
    .replace(/[→↳⇒]/g, '->')
    .replace(/[←⇐]/g, '<-')
    .replace(/↔/g, '<->')
    .replace(/[✓✔✅]/g, 'Si')
    .replace(/[✗✘✕❌]/g, 'No')
    .replace(/[—–−]/g, '-')
    .replace(/€/g, 'EUR')
    .replace(/[“”«»]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/…/g, '...')
    .replace(/\s*[·•]\s*/g, ' · ');

  // Conserva saltos de línea, ASCII imprimible (0x20-0x7E) y Latin-1 español (0xA0-0xFF)
  // eslint-disable-next-line no-control-regex
  str = str.replace(/[^\n\r\x20-\x7E\xA0-\xFF]/g, '');

  return str
    .split('\n')
    .map(line => line.replace(/[ \t]{2,}/g, ' ').trimEnd())
    .join('\n')
    .trim();
}

export function sanitizePdfRow(row: Array<string | number | null | undefined>): Array<string | number> {
  return row.map(cell => (typeof cell === 'number' ? cell : sanitizePdfText(cell)));
}

export function sanitizePdfRows(
  rows: Array<Array<string | number | null | undefined>>
): Array<Array<string | number>> {
  return rows.map(sanitizePdfRow);
}

/**
 * Preset principal para tablas de datos en PDFs de AM Manager:
 * cabecera BRAND_EMERALD con texto blanco, bordes SLATE_200 y filas zebra WHITE / SLATE_50.
 */
export function getPrimaryTableStyles(opts?: { fontSize?: number; cellPadding?: number }) {
  const fontSize = opts?.fontSize ?? 8.5;
  const cellPadding = opts?.cellPadding ?? 3;
  return {
    theme: 'grid' as const,
    styles: {
      font: 'helvetica',
      fontSize,
      cellPadding,
      textColor: PDF_COLORS.SLATE_900,
      lineColor: PDF_COLORS.SLATE_200,
      lineWidth: 0.2,
      valign: 'middle' as const,
    },
    headStyles: {
      fillColor: PDF_COLORS.BRAND_EMERALD,
      textColor: PDF_COLORS.WHITE,
      fontStyle: 'bold' as const,
      fontSize,
      lineColor: PDF_COLORS.BRAND_EMERALD_DARK,
      lineWidth: 0.2,
    },
    bodyStyles: {
      fillColor: PDF_COLORS.WHITE,
      textColor: PDF_COLORS.SLATE_900,
    },
    alternateRowStyles: {
      fillColor: PDF_COLORS.SLATE_50,
      textColor: PDF_COLORS.SLATE_900,
    },
  };
}

/**
 * Preset sutil para bloques de resumen, KPIs o destacados sin recargar visualmente:
 * cabecera SLATE_100 con texto SLATE_700 y borde fino SLATE_200.
 */
export function getSubtleTableStyles(opts?: { fontSize?: number; cellPadding?: number }) {
  const fontSize = opts?.fontSize ?? 8.5;
  const cellPadding = opts?.cellPadding ?? 3;
  return {
    theme: 'grid' as const,
    styles: {
      font: 'helvetica',
      fontSize,
      cellPadding,
      textColor: PDF_COLORS.SLATE_700,
      lineColor: PDF_COLORS.SLATE_200,
      lineWidth: 0.2,
      valign: 'middle' as const,
    },
    headStyles: {
      fillColor: PDF_COLORS.SLATE_100,
      textColor: PDF_COLORS.SLATE_700,
      fontStyle: 'bold' as const,
      fontSize,
      lineColor: PDF_COLORS.SLATE_200,
      lineWidth: 0.25,
    },
    bodyStyles: {
      fillColor: PDF_COLORS.WHITE,
      textColor: PDF_COLORS.SLATE_900,
    },
    alternateRowStyles: {
      fillColor: PDF_COLORS.SLATE_50,
      textColor: PDF_COLORS.SLATE_900,
    },
  };
}
