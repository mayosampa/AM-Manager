import { Player } from '../../../types';
import { getGroupForPosition, isCatalogPosition } from '../domain/positions';
import { normalizeRfafText } from '../../../shared/utils/textNormalize';

export interface ImportedRosterRow {
  tempId: string;
  number: number;
  name: string;
  position: string;
  foot: string;
  selected: boolean;
  isDuplicate?: boolean;
}

const VALID_FEET = ['Diestro', 'Zurdo', 'Ambidiestro'] as const;

function mapPositionCell(raw?: unknown): string {
  const norm = normalizeRfafText(String(raw ?? ''));
  if (!norm) return 'MC';
  const upper = norm.trim();
  if (isCatalogPosition(upper)) return upper;
  if (upper.includes('PORT') || upper === 'PT') return 'POR';
  if (upper.includes('LAT') && upper.includes('DER')) return 'LD';
  if (upper.includes('LAT') && upper.includes('IZQ')) return 'LI';
  if (upper.includes('DEF') || upper === 'DF') return 'DFC';
  if (upper.includes('PIV') || upper.includes('MCD')) return 'MCD';
  if (upper.includes('MEDIAP') || upper === 'MP') return 'MCO';
  if (upper.includes('EXT') && upper.includes('DER')) return 'ED';
  if (upper.includes('EXT') && upper.includes('IZQ')) return 'EI';
  if (upper.includes('DEL') || upper.includes('ATAC') || upper === 'DL') return 'DC';
  return 'MC';
}

function mapFootCell(raw?: unknown): string {
  const norm = normalizeRfafText(String(raw ?? ''));
  if (norm.includes('ZURD') || norm.includes('IZQ')) return 'Zurdo';
  if (norm.includes('AMBID') || norm.includes('DOS')) return 'Ambidiestro';
  for (const f of VALID_FEET) {
    if (normalizeRfafText(f) === norm) return f;
  }
  return 'Diestro';
}

function detectColumnKey(keys: string[], aliases: string[]): string | undefined {
  for (const key of keys) {
    const norm = normalizeRfafText(key);
    if (aliases.some(alias => norm === alias || norm.includes(alias))) {
      return key;
    }
  }
  return undefined;
}

/**
 * Lee un archivo CSV o Excel (.xlsx/.xls) subido por el propio entrenador/club.
 * Solo procesa columnas deportivas básicas (Dorsal, Nombre o Apodo, Posición, Pierna).
 */
export async function parseRosterFile(
  file: File,
  existingPlayers: Player[]
): Promise<ImportedRosterRow[]> {
  const XLSX = await import('xlsx');
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new Error('El archivo no contiene ninguna hoja de cálculo.');
  }
  const sheet = workbook.Sheets[firstSheetName];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });

  if (!rawRows || rawRows.length === 0) {
    throw new Error('No se encontraron filas con datos en el archivo.');
  }

  const keys = Object.keys(rawRows[0] || {});
  const nameKey = detectColumnKey(keys, ['NOMBRE O APODO', 'NOMBRE', 'APODO', 'JUGADOR', 'NAME']);
  const numberKey = detectColumnKey(keys, ['DORSAL', 'NUMERO', 'NUM', 'NRO', 'NUMBER']);
  const posKey = detectColumnKey(keys, ['POSICION', 'POS', 'DEMARCACION', 'POSITION']);
  const footKey = detectColumnKey(keys, ['PIERNA', 'PIE', 'FOOT']);

  const usedNumbers = new Set<number>(
    (existingPlayers || []).filter(p => p && p.isActive !== false).map(p => p.number)
  );
  const existingNames = new Set<string>(
    (existingPlayers || [])
      .filter(p => p && p.isActive !== false)
      .map(p => normalizeRfafText(p.name))
  );

  const nextFreeNumber = (): number => {
    for (let n = 1; n <= 99; n++) {
      if (!usedNumbers.has(n)) {
        usedNumbers.add(n);
        return n;
      }
    }
    return 0;
  };

  const result: ImportedRosterRow[] = [];

  for (let idx = 0; idx < rawRows.length; idx++) {
    const row = rawRows[idx];
    const fallbackNameKey = nameKey || keys.find(k => !/^(dorsal|num|pos)/i.test(normalizeRfafText(k))) || keys[0];
    const rawName = String(row[fallbackNameKey] ?? '').trim();
    if (!rawName) continue;

    const rawNumVal = numberKey ? Number(String(row[numberKey] ?? '').replace(/[^\d]/g, '')) : NaN;
    const validNum =
      Number.isInteger(rawNumVal) && rawNumVal >= 0 && rawNumVal <= 99 ? rawNumVal : nextFreeNumber();
    usedNumbers.add(validNum);

    const position = posKey ? mapPositionCell(row[posKey]) : 'MC';
    const foot = footKey ? mapFootCell(row[footKey]) : 'Diestro';
    const isDuplicate = existingNames.has(normalizeRfafText(rawName));

    result.push({
      tempId: `imp_${idx}_${Math.random().toString(36).slice(2, 7)}`,
      number: validNum,
      name: rawName.slice(0, 60),
      position,
      foot,
      selected: !isDuplicate,
      isDuplicate,
    });
  }

  if (result.length === 0) {
    throw new Error('No se encontraron nombres o apodos de jugadores válidos en el archivo.');
  }

  return result;
}

/**
 * Construye objetos Player a partir de las filas confirmadas por el entrenador.
 */
export function buildPlayersFromImportedRows(rows: ImportedRosterRow[]): Player[] {
  return rows
    .filter(r => r.selected && r.name.trim().length > 0)
    .map(r => {
      const pos = r.position || 'MC';
      const posGroup = getGroupForPosition(pos) || 'Medios';
      return {
        id: Math.random().toString(36).slice(2, 11),
        number: Number.isInteger(r.number) && r.number >= 0 && r.number <= 99 ? r.number : 0,
        name: r.name.trim(),
        position: pos,
        positionGroup: posGroup,
        status: 'available',
        isActive: true,
        height: '',
        foot: r.foot || 'Diestro',
        stats: {
          matchesPlayed: 0,
          minutesPlayed: 0,
          goals: 0,
          assists: 0,
          yellowCards: 0,
          redCards: 0,
        },
        attendance: { trainingPercentage: 100, matchPercentage: 100 },
        evaluations: [],
        notes: '',
      };
    });
}

/**
 * Descarga una plantilla Excel de ejemplo con apodos e iniciales (minimización RGPD).
 */
export async function downloadRosterTemplateExcel(): Promise<void> {
  const XLSX = await import('xlsx');
  const rows = [
    { Dorsal: 1, 'Nombre o Apodo': 'Dani', Posición: 'POR', Pierna: 'Diestro' },
    { Dorsal: 4, 'Nombre o Apodo': 'J. Pérez', Posición: 'DFC', Pierna: 'Diestro' },
    { Dorsal: 9, 'Nombre o Apodo': 'Álex', Posición: 'DC', Pierna: 'Zurdo' },
  ];
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Plantilla');
  XLSX.writeFile(workbook, 'plantilla_am_manager.xlsx');
}
