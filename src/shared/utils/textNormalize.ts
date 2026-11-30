/**
 * Normaliza un texto eliminando tildes, signos de puntuación y espacios redundantes
 * para cotejar nombres de clubes/equipos entre calendarios y clasificaciones oficiales.
 */
export function normalizeRfafText(text?: string): string {
  if (!text) return '';
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[,.;:()\-_/]+/g, ' ')
    .toUpperCase()
    .replace(/\s+/g, ' ')
    .trim();
}
