import { format } from 'date-fns';
import { es } from 'date-fns/locale';

/**
 * Parsea de forma segura un string ISO (`YYYY-MM-DD` o timestamp) a Date local sin desfase UTC.
 */
export function parseLocalDateSafe(raw?: string | null): Date | null {
  if (!raw || typeof raw !== 'string') return null;
  const clean = raw.trim();
  const isoDayMatch = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(clean);
  if (isoDayMatch) {
    const year = Number(isoDayMatch[1]);
    const month = Number(isoDayMatch[2]) - 1;
    const day = Number(isoDayMatch[3]);
    const parsed = new Date(year, month, day);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  const d = new Date(clean);
  return Number.isNaN(d.getTime()) ? null : d;
}

/**
 * Formato legible español corto: "29 nov" (o "29 nov 2027" si pertenece a otro año).
 */
export function formatSpanishShortDate(raw?: string | null, includeYearIfDifferent = false): string {
  const parsed = parseLocalDateSafe(raw);
  if (!parsed) return raw || '—';
  const currentYear = new Date().getFullYear();
  if (includeYearIfDifferent && parsed.getFullYear() !== currentYear) {
    return format(parsed, 'd MMM yyyy', { locale: es }).replace(/\.$/, '');
  }
  return format(parsed, 'd MMM', { locale: es }).replace(/\.$/, '');
}

/**
 * Formato numérico español: "29/11/2026".
 */
export function formatSpanishNumericDate(raw?: string | null): string {
  const parsed = parseLocalDateSafe(raw);
  if (!parsed) return raw || '—';
  return format(parsed, 'dd/MM/yyyy', { locale: es });
}

/**
 * Formato completo legible: "domingo, 29 nov 2026".
 */
export function formatSpanishLongDate(raw?: string | null): string {
  const parsed = parseLocalDateSafe(raw);
  if (!parsed) return raw || '—';
  return format(parsed, "EEEE, d 'de' MMM yyyy", { locale: es }).replace(
    /^\w/,
    c => c.toUpperCase()
  );
}
