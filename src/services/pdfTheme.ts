/**
 * Sistema de Diseño Editorial Único para todos los PDFs de AM Manager.
 * Paleta clara coherente con la aplicación (#F8FAFC / #FFFFFF / #E2E8F0 / #059669),
 * presets compactos de autoTable, poda de columnas vacías y saneamiento tipográfico WinAnsi.
 */

export type PdfRgb = [number, number, number];
export type PdfTone = 'neutral' | 'emerald' | 'amber' | 'rose' | 'blue';
export type PdfPillTone = 'emerald' | 'amber' | 'rose' | 'slate' | 'blue';

export const PDF_COLORS = {
  BRAND_EMERALD: [5, 150, 105] as PdfRgb,         // #059669
  BRAND_EMERALD_SOFT: [236, 253, 245] as PdfRgb,  // #ECFDF5
  BRAND_EMERALD_DARK: [4, 120, 87] as PdfRgb,     // #047857
  SLATE_900: [15, 23, 42] as PdfRgb,              // #0F172A (solo texto, nunca fondos de cabecera)
  SLATE_700: [51, 65, 85] as PdfRgb,              // #334155
  SLATE_500: [100, 116, 139] as PdfRgb,           // #64748B
  SLATE_200: [226, 232, 240] as PdfRgb,           // #E2E8F0
  SLATE_100: [241, 245, 249] as PdfRgb,           // #F1F5F9
  SLATE_50: [248, 250, 252] as PdfRgb,            // #F8FAFC
  WHITE: [255, 255, 255] as PdfRgb,               // #FFFFFF
  SUCCESS: [5, 150, 105] as PdfRgb,               // #059669
  WARNING: [217, 119, 6] as PdfRgb,               // #D97706
  WARNING_SOFT: [255, 251, 235] as PdfRgb,        // #FFFBEB
  DANGER: [220, 38, 38] as PdfRgb,                // #DC2626
  DANGER_SOFT: [254, 242, 242] as PdfRgb,         // #FEF2F2
  BLUE: [29, 78, 216] as PdfRgb,                  // #1D4ED8
  BLUE_SOFT: [239, 246, 255] as PdfRgb,           // #EFF6FF
  BLUE_BORDER: [191, 219, 254] as PdfRgb,         // #BFDBFE
  EMERALD_PILL_BG: [209, 250, 229] as PdfRgb,     // #D1FAE5
  EMERALD_PILL_TEXT: [6, 95, 70] as PdfRgb,       // #065F46
  EMERALD_PILL_BORDER: [167, 243, 208] as PdfRgb, // #A7F3D0
  AMBER_PILL_BG: [254, 243, 199] as PdfRgb,       // #FEF3C7
  AMBER_PILL_TEXT: [146, 64, 14] as PdfRgb,       // #92400E
  AMBER_PILL_BORDER: [253, 230, 138] as PdfRgb,   // #FDE68A
  ROSE_PILL_BG: [254, 226, 226] as PdfRgb,        // #FEE2E2
  ROSE_PILL_TEXT: [153, 27, 27] as PdfRgb,        // #991B1B
  ROSE_PILL_BORDER: [254, 202, 202] as PdfRgb,    // #FECACA
  SLATE_PILL_BG: [241, 245, 249] as PdfRgb,       // #F1F5F9
  SLATE_PILL_TEXT: [51, 65, 85] as PdfRgb,        // #334155
  SLATE_PILL_BORDER: [203, 213, 225] as PdfRgb,   // #CBD5E1
} as const;

export const PDF_PILL_PALETTE: Record<PdfPillTone, { bg: PdfRgb; text: PdfRgb; border: PdfRgb }> = {
  emerald: {
    bg: PDF_COLORS.EMERALD_PILL_BG,
    text: PDF_COLORS.EMERALD_PILL_TEXT,
    border: PDF_COLORS.EMERALD_PILL_BORDER,
  },
  amber: {
    bg: PDF_COLORS.AMBER_PILL_BG,
    text: PDF_COLORS.AMBER_PILL_TEXT,
    border: PDF_COLORS.AMBER_PILL_BORDER,
  },
  rose: {
    bg: PDF_COLORS.ROSE_PILL_BG,
    text: PDF_COLORS.ROSE_PILL_TEXT,
    border: PDF_COLORS.ROSE_PILL_BORDER,
  },
  slate: {
    bg: PDF_COLORS.SLATE_PILL_BG,
    text: PDF_COLORS.SLATE_PILL_TEXT,
    border: PDF_COLORS.SLATE_PILL_BORDER,
  },
  blue: {
    bg: PDF_COLORS.BLUE_SOFT,
    text: PDF_COLORS.BLUE,
    border: PDF_COLORS.BLUE_BORDER,
  },
};

export const PDF_KPI_VALUE_COLORS: Record<PdfTone, PdfRgb> = {
  neutral: PDF_COLORS.SLATE_900,
  emerald: PDF_COLORS.BRAND_EMERALD,
  amber: PDF_COLORS.WARNING,
  rose: PDF_COLORS.DANGER,
  blue: PDF_COLORS.BLUE,
};

export const PDF_MARGIN_X = 12;
export const PDF_FOOTER_SPACE = 15;

export type PdfCellPadding = number | { top: number; right: number; bottom: number; left: number };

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
export function getPrimaryTableStyles(opts?: { fontSize?: number; cellPadding?: PdfCellPadding }) {
  const fontSize = opts?.fontSize ?? 8.5;
  const cellPadding = opts?.cellPadding ?? 3;
  return {
    theme: 'grid' as const,
    rowPageBreak: 'avoid' as const,
    styles: {
      font: 'helvetica',
      fontSize,
      cellPadding,
      textColor: PDF_COLORS.SLATE_900,
      lineColor: PDF_COLORS.SLATE_200,
      lineWidth: 0.15,
      valign: 'middle' as const,
    },
    headStyles: {
      fillColor: PDF_COLORS.BRAND_EMERALD,
      textColor: PDF_COLORS.WHITE,
      fontStyle: 'bold' as const,
      fontSize,
      lineColor: PDF_COLORS.BRAND_EMERALD_DARK,
      lineWidth: 0.15,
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
export function getSubtleTableStyles(opts?: { fontSize?: number; cellPadding?: PdfCellPadding }) {
  const fontSize = opts?.fontSize ?? 8.5;
  const cellPadding = opts?.cellPadding ?? 3;
  return {
    theme: 'grid' as const,
    rowPageBreak: 'avoid' as const,
    styles: {
      font: 'helvetica',
      fontSize,
      cellPadding,
      textColor: PDF_COLORS.SLATE_700,
      lineColor: PDF_COLORS.SLATE_200,
      lineWidth: 0.15,
      valign: 'middle' as const,
    },
    headStyles: {
      fillColor: PDF_COLORS.SLATE_100,
      textColor: PDF_COLORS.SLATE_700,
      fontStyle: 'bold' as const,
      fontSize,
      lineColor: PDF_COLORS.SLATE_200,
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
 * Preset de densidad editorial compacta optimizado para maximizar filas útiles por folio A4
 * sin cortar filas por la mitad (`rowPageBreak: 'avoid'`).
 */
export function getCompactTableStyles(opts?: {
  variant?: 'primary' | 'subtle';
  fontSize?: number;
  headFontSize?: number;
  cellPadding?: PdfCellPadding;
  headCellPadding?: PdfCellPadding;
}) {
  const isSubtle = opts?.variant === 'subtle';
  const fontSize = opts?.fontSize ?? 8.2;
  const headFontSize = opts?.headFontSize ?? 8;
  const cellPadding = opts?.cellPadding ?? { top: 1.7, right: 2.5, bottom: 1.7, left: 2.5 };
  const headCellPadding = opts?.headCellPadding ?? { top: 2.0, right: 2.5, bottom: 2.0, left: 2.5 };

  return {
    theme: 'grid' as const,
    rowPageBreak: 'avoid' as const,
    styles: {
      font: 'helvetica',
      fontSize,
      cellPadding,
      textColor: PDF_COLORS.SLATE_900,
      lineColor: PDF_COLORS.SLATE_200,
      lineWidth: 0.15,
      valign: 'middle' as const,
    },
    headStyles: {
      fillColor: isSubtle ? PDF_COLORS.SLATE_100 : PDF_COLORS.BRAND_EMERALD,
      textColor: isSubtle ? PDF_COLORS.SLATE_700 : PDF_COLORS.WHITE,
      fontStyle: 'bold' as const,
      fontSize: headFontSize,
      cellPadding: headCellPadding,
      lineColor: isSubtle ? PDF_COLORS.SLATE_200 : PDF_COLORS.BRAND_EMERALD_DARK,
      lineWidth: 0.15,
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

export interface PrunableColumnDef {
  key: string;
  header: string;
  width?: number;
  halign?: 'left' | 'center' | 'right';
  fontStyle?: 'normal' | 'bold' | 'italic' | 'bolditalic';
}

export function isPdfCellEmpty(val: unknown): boolean {
  if (val === null || val === undefined) return true;
  if (typeof val === 'number') return !Number.isFinite(val);
  const str = String(val).trim();
  if (!str) return true;
  return str === '-' || str === '—' || str === '–' || str.toUpperCase() === 'N/D' || str.toUpperCase() === 'N/A';
}

/**
 * Elimina automáticamente cualquier columna opcional cuyo 100% de filas estén vacías
 * y reajusta anchos proporcionalmente para que nunca queden huecos en blanco a la derecha.
 */
export function pruneEmptyColumns<T extends PrunableColumnDef>(
  columns: T[],
  rows: Array<Array<string | number | null | undefined>>,
  options?: { alwaysKeep?: string[]; tableWidthMm?: number }
): {
  columns: T[];
  head: Array<string | number>;
  body: Array<Array<string | number>>;
  keptIndices: number[];
  columnIndexByKey: Record<string, number>;
  columnStyles: Record<number, { cellWidth?: number; halign?: 'left' | 'center' | 'right'; fontStyle?: 'normal' | 'bold' | 'italic' | 'bolditalic' }>;
} {
  const keepSet = new Set(options?.alwaysKeep || []);
  const keptIndices: number[] = [];

  columns.forEach((col, colIdx) => {
    if (keepSet.has(col.key) || keepSet.has(col.header) || rows.length === 0) {
      keptIndices.push(colIdx);
      return;
    }
    const hasAnyValue = rows.some(r => !isPdfCellEmpty(r[colIdx]));
    if (hasAnyValue) keptIndices.push(colIdx);
  });

  if (keptIndices.length === 0 && columns.length > 0) {
    keptIndices.push(...columns.map((_, idx) => idx));
  }

  const keptColumns = keptIndices.map(i => columns[i]);
  const allHaveWidth = keptColumns.every(c => typeof c.width === 'number' && c.width! > 0);
  const totalFixedW = keptColumns.reduce((acc, c) => acc + (c.width || 0), 0);
  const scale =
    allHaveWidth && options?.tableWidthMm && totalFixedW > 0
      ? options.tableWidthMm / totalFixedW
      : 1;

  const columnStyles: Record<
    number,
    { cellWidth?: number; halign?: 'left' | 'center' | 'right'; fontStyle?: 'normal' | 'bold' | 'italic' | 'bolditalic' }
  > = {};
  const columnIndexByKey: Record<string, number> = {};

  keptColumns.forEach((col, newIdx) => {
    columnIndexByKey[col.key] = newIdx;
    const style: { cellWidth?: number; halign?: 'left' | 'center' | 'right'; fontStyle?: 'normal' | 'bold' | 'italic' | 'bolditalic' } = {};
    if (typeof col.width === 'number' && col.width > 0) {
      style.cellWidth = Math.round(col.width * scale * 100) / 100;
    }
    if (col.halign) style.halign = col.halign;
    if (col.fontStyle) style.fontStyle = col.fontStyle;
    if (Object.keys(style).length > 0) columnStyles[newIdx] = style;
  });

  const head = sanitizePdfRow(keptColumns.map(c => c.header));
  const body = sanitizePdfRows(rows.map(row => keptIndices.map(origIdx => row[origIdx] ?? '-')));

  return {
    columns: keptColumns,
    head,
    body,
    keptIndices,
    columnIndexByKey,
    columnStyles,
  };
}
