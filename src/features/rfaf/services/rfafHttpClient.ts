import { supabase } from '../../../services/supabase';

export interface FederationUrlParams {
  origin: string;
  pathname: string;
  codCompeticion?: string;
  codGrupo?: string;
  codTemporada?: string;
  codJornada?: string;
  codigoEquipo?: string;
}

/**
 * Extrae los parámetros clave de cualquier URL pública de competición federativa (NFG_CmpJornada, NFG_VisCalendario_Vis, NFG_VisClasificacion).
 */
export function extractFederationUrlParams(rawUrl: string): FederationUrlParams | null {
  try {
    const parsed = new URL((rawUrl || '').trim());
    const getParam = (...keys: string[]): string | undefined => {
      for (const [k, v] of parsed.searchParams.entries()) {
        if (keys.some(target => target.toLowerCase() === k.toLowerCase()) && v && v.trim()) {
          return v.trim();
        }
      }
      return undefined;
    };

    return {
      origin: parsed.origin,
      pathname: parsed.pathname,
      codCompeticion: getParam('CodCompeticion', 'codcompeticion'),
      codGrupo: getParam('CodGrupo', 'codgrupo'),
      codTemporada: getParam('CodTemporada', 'codtemporada'),
      codJornada: getParam('CodJornada', 'codjornada') || '1',
      codigoEquipo: getParam('Codigo_Equipo', 'codigo_equipo', 'codequipo', 'CodEquipo'),
    };
  } catch {
    return null;
  }
}

/**
 * A partir de cualquier enlace de la competición (ej. NFG_CmpJornada), construye el enlace al calendario completo de la temporada (NFG_VisCalendario_Vis).
 */
export function resolveCalendarUrl(rawUrl: string): string {
  const params = extractFederationUrlParams(rawUrl);
  if (params && params.codCompeticion && params.codGrupo && params.codTemporada) {
    return `${params.origin}/pnfg/NPcd/NFG_VisCalendario_Vis?cod_primaria=1000120&codtemporada=${params.codTemporada}&codcompeticion=${params.codCompeticion}&codgrupo=${params.codGrupo}&CodJornada=${params.codJornada || '1'}`;
  }
  return (rawUrl || '').trim();
}

/**
 * A partir de cualquier enlace de la competición (ej. NFG_CmpJornada), construye el enlace a la tabla de clasificación oficial actual (NFG_VisClasificacion).
 * Se omite `codjornada` para que el servidor devuelva siempre la clasificación de la última jornada disputada.
 */
export function resolveStandingsUrl(rawUrl: string): string {
  const params = extractFederationUrlParams(rawUrl);
  if (params && params.codCompeticion && params.codGrupo && params.codTemporada) {
    return `${params.origin}/pnfg/NPcd/NFG_VisClasificacion?cod_primaria=1000120&codcompeticion=${params.codCompeticion}&codgrupo=${params.codGrupo}&codtemporada=${params.codTemporada}`;
  }
  return (rawUrl || '').trim();
}

/**
 * A partir de cualquier enlace de la competición, construye el enlace a la vista de jornada (NFG_CmpJornada).
 */
export function resolveJornadaUrl(rawUrl: string): string {
  const params = extractFederationUrlParams(rawUrl);
  if (params && params.codCompeticion && params.codGrupo && params.codTemporada) {
    return `${params.origin}/pnfg/NPcd/NFG_CmpJornada?cod_primaria=1000120&CodCompeticion=${params.codCompeticion}&CodGrupo=${params.codGrupo}&CodTemporada=${params.codTemporada}&CodJornada=${params.codJornada || '1'}`;
  }
  return (rawUrl || '').trim();
}

/**
 * Descarga el HTML de una página pública de competición (solo calendario y clasificación) a través
 * exclusivamente del endpoint autenticado `/api/fed-proxy`, sin utilizar proxies de terceros.
 */
export async function fetchRfafHtmlDirect(targetUrl: string): Promise<string> {
  const cleanUrl = (targetUrl || '').trim();
  if (!cleanUrl || !/^https?:\/\//i.test(cleanUrl)) {
    throw new Error('Introduce un enlace válido que comience por https://');
  }

  const {
    data: { session },
  } = await supabase.auth.getSession();
  const accessToken = session?.access_token;
  if (!accessToken) {
    throw new Error('Inicia sesión para consultar los datos públicos de la competición.');
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(`/api/fed-proxy?url=${encodeURIComponent(cleanUrl)}`, {
      signal: controller.signal,
      cache: 'no-store',
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });
    clearTimeout(timeout);

    if (res.ok) {
      const text = await res.text();
      if (
        text &&
        text.trim().length > 200 &&
        !text.includes('No se ha aceptado el cookie') &&
        !text.includes('export default async function handler')
      ) {
        return text;
      }
      throw new Error(
        'La página de competición no devolvió datos legibles. Puedes copiar y pegar el contenido manualmente en el cuadro de texto.'
      );
    }

    const errData = await res.json().catch(() => null);
    const upstreamStatus = errData?.upstreamStatus ?? res.status;
    const reason = errData?.reason || null;
    const diag =
      reason || errData?.upstreamStatus !== undefined
        ? ` (Código: ${upstreamStatus} · ${reason || 'sin detalle'})`
        : '';
    const err = new Error(
      `${errData?.error || 'No se pudo conectar directamente con la web de la competición. Revisa el enlace o pega el contenido manualmente.'}${diag}`
    );
    throw Object.assign(err, { upstreamStatus, reason });
  } catch (err: any) {
    clearTimeout(timeout);
    if (err?.name === 'AbortError') {
      throw new Error('Tiempo de espera agotado al consultar la competición.');
    }
    throw err instanceof Error
      ? err
      : new Error('No se pudo conectar directamente con la web de la competición.');
  }
}
