/**
 * Núcleo del proxy de lectura de páginas públicas de competición.
 *
 * Lo comparten la función serverless de Vercel (`api/fed-proxy.js`) y el middleware
 * de desarrollo de Vite (`vite.config.ts`). Los archivos con prefijo `_` en `/api`
 * no se publican como endpoint en Vercel.
 *
 * Seguridad: NO es un proxy abierto. Solo permite GET por HTTPS a las páginas públicas
 * de consulta de competición (jornada, calendario y clasificación) de la plataforma federativa
 * (exclusivamente datos de clubes/competiciones, nunca fichas personales),
 * bloquea hosts locales/privados y limita tamaño y tiempo.
 */

const ALLOWED_PAGE = /^\/pnfg\/NPcd\/NFG_(VisCalendario_Vis|CmpJornada|VisClasificacion|CmpClasificacion)$/i;
const ALLOWED_REDIRECT_PAGE = /^\/pnfg\/(NPcd\/NFG_(VisCalendario_Vis|CmpJornada|VisClasificacion|CmpClasificacion)|NPcd\/NLogin|NLogin)$/i;
const PRIVATE_HOST = /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|0\.|169\.254\.|\[?::1\]?$|\[?fe80:|\[?fc00:|\[?fd00:)/i;
const ALLOWED_HOSTS = new Set([
  'www.rfaf.es',
  'rfaf.es',
  'www.rffm.es',
  'rffm.es',
  'intranet.rffm.es',
  'www.fcf.cat',
  'fcf.cat',
  'www.ffcv.es',
  'ffcv.es',
  'resultadosffcv.isquad.es',
  'www.rfgf.es',
  'rfgf.es',
]);
const MAX_BYTES = 4 * 1024 * 1024;
const TIMEOUT_MS = 14000;

export class FedProxyError extends Error {
  constructor(message, status = 400, details = {}) {
    super(message);
    this.status = status;
    this.upstreamStatus = details.upstreamStatus ?? null;
    this.reason = details.reason ?? null;
  }
}

export function validateFederationUrl(raw) {
  let url;
  try {
    url = new URL(String(raw || '').trim());
  } catch {
    throw new FedProxyError('El enlace no es una URL válida.');
  }
  if (url.protocol !== 'https:' || url.port !== '') {
    throw new FedProxyError('Solo se admiten enlaces https:// en puerto estándar.');
  }
  const host = url.hostname.toLowerCase();
  if (
    PRIVATE_HOST.test(host) ||
    /^\d+\.\d+\.\d+\.\d+$/.test(host) ||
    !host.includes('.') ||
    !ALLOWED_HOSTS.has(host)
  ) {
    throw new FedProxyError('Host de federación no permitido.');
  }
  if (!ALLOWED_PAGE.test(url.pathname)) {
    throw new FedProxyError(
      'Este enlace no es una página pública de competición compatible (jornada, calendario o clasificación).'
    );
  }
  const lowerSearch = url.search.toLowerCase();
  if (!lowerSearch.includes('codcompeticion=') || !lowerSearch.includes('codgrupo=')) {
    throw new FedProxyError(
      'El enlace está cortado o incompleto (faltan CodCompeticion y CodGrupo). Copia y pega la dirección completa desde el navegador.'
    );
  }
  return url;
}

function detectCharset(contentType, bytes) {
  const fromHeader = /charset=([\w-]+)/i.exec(contentType || '');
  if (fromHeader) return fromHeader[1].toLowerCase();
  const head = new TextDecoder('latin1').decode(bytes.subarray(0, 2048));
  const fromMeta = /charset=["']?([\w-]+)/i.exec(head);
  return fromMeta ? fromMeta[1].toLowerCase() : 'iso-8859-15';
}

function decodeBytes(bytes, charset) {
  const candidates = [charset, charset.startsWith('iso-8859') ? 'latin1' : 'utf-8', 'latin1'];
  for (const enc of candidates) {
    try {
      return new TextDecoder(enc).decode(bytes);
    } catch {
      // probar siguiente codificación
    }
  }
  return new TextDecoder().decode(bytes);
}

function extractSetCookies(headers) {
  if (typeof headers.getSetCookie === 'function') {
    return headers.getSetCookie();
  }
  const single = headers.get('set-cookie');
  return single ? single.split(/,(?=\s*[A-Za-z0-9_\-]+=)/) : [];
}

function isValidCompetitionHtml(text) {
  if (!text || text.trim().length < 500) return false;
  if (text.includes('No se ha aceptado el cookie')) return false;
  return /<table|font_widgetL|anchogoles/i.test(text);
}

/**
 * Descarga la página validada manteniendo una jarra de cookies en memoria durante el apretón de manos
 * Novanet (`302 -> /pnfg/NLogin -> 302 -> NFG_...` o handshake explícito en `/pnfg/NPcd/NLogin`)
 * directamente contra el servidor federativo, sin delegar peticiones en relays ni terceros externos.
 */
export async function fetchFederationPage(raw) {
  const initialUrl = validateFederationUrl(raw);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  const cookieJar = new Map();
  const storeCookies = headers => {
    for (const sc of extractSetCookies(headers)) {
      const firstPart = String(sc || '').split(';')[0];
      const eqIdx = firstPart.indexOf('=');
      if (eqIdx > 0) {
        const k = firstPart.slice(0, eqIdx).trim();
        const v = firstPart.slice(eqIdx + 1).trim();
        if (k) cookieJar.set(k, v);
      }
    }
  };

  const buildHeaders = referer => {
    const cookieStr = Array.from(cookieJar.entries())
      .map(([k, v]) => `${k}=${v}`)
      .join('; ');
    return {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      Accept:
        'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
      'Accept-Language': 'es-ES,es;q=0.9',
      Referer: referer || `${initialUrl.origin}/`,
      'Upgrade-Insecure-Requests': '1',
      'Sec-Fetch-Dest': 'document',
      'Sec-Fetch-Mode': 'navigate',
      'Sec-Fetch-Site': 'same-origin',
      'Sec-Fetch-User': '?1',
      'Sec-Ch-Ua': '"Google Chrome";v="131", "Chromium";v="131", "Not_A Brand";v="24"',
      'Sec-Ch-Ua-Mobile': '?0',
      'Sec-Ch-Ua-Platform': '"Windows"',
      'Cache-Control': 'no-cache',
      Pragma: 'no-cache',
      ...(cookieStr ? { Cookie: cookieStr } : {}),
    };
  };

  const followWithCookies = async (startUrl, initialReferer) => {
    let currentUrl = startUrl;
    let currentReferer = initialReferer || `${initialUrl.origin}/`;

    for (let hop = 0; hop < 6; hop++) {
      const res = await fetch(currentUrl, {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: buildHeaders(currentReferer),
      });

      storeCookies(res.headers);

      if (res.status >= 300 && res.status < 400) {
        const loc = res.headers.get('location');
        // Drenar cuerpo para liberar conexión HTTP
        await res.arrayBuffer().catch(() => {});
        if (!loc) {
          return {
            ok: false,
            status: res.status,
            html: '',
            byteLength: 0,
            reason: `redirect_${res.status}_without_location`,
          };
        }
        let nextUrl;
        try {
          nextUrl = new URL(loc, currentUrl);
        } catch {
          return {
            ok: false,
            status: res.status,
            html: '',
            byteLength: 0,
            reason: `invalid_redirect_location`,
          };
        }
        if (
          nextUrl.protocol !== 'https:' ||
          nextUrl.port !== '' ||
          nextUrl.hostname !== initialUrl.hostname ||
          !ALLOWED_REDIRECT_PAGE.test(nextUrl.pathname)
        ) {
          return {
            ok: false,
            status: res.status,
            html: '',
            byteLength: 0,
            reason: `redirect_disallowed:${nextUrl.hostname}${nextUrl.pathname}`,
          };
        }
        currentReferer = currentUrl;
        currentUrl = nextUrl.toString();
        continue;
      }

      const declaredLen = Number(res.headers.get('content-length') || 0);
      if (declaredLen > MAX_BYTES) {
        return {
          ok: false,
          status: res.status,
          html: '',
          byteLength: declaredLen,
          reason: `response_too_large:${declaredLen}`,
        };
      }

      const bytes = new Uint8Array(await res.arrayBuffer());
      if (bytes.byteLength > MAX_BYTES) {
        return {
          ok: false,
          status: res.status,
          html: '',
          byteLength: bytes.byteLength,
          reason: `response_too_large:${bytes.byteLength}`,
        };
      }

      const html = decodeBytes(bytes, detectCharset(res.headers.get('content-type'), bytes));

      if (!res.ok) {
        return {
          ok: false,
          status: res.status,
          html,
          byteLength: bytes.byteLength,
          reason: `upstream_http_${res.status}`,
        };
      }

      if (html.includes('No se ha aceptado el cookie')) {
        return {
          ok: false,
          status: res.status,
          html,
          byteLength: bytes.byteLength,
          reason: 'cookie_not_accepted',
        };
      }

      if (bytes.byteLength === 0) {
        return {
          ok: false,
          status: res.status,
          html: '',
          byteLength: 0,
          reason: 'empty_body_0_bytes',
        };
      }

      if (!isValidCompetitionHtml(html)) {
        return {
          ok: false,
          status: res.status,
          html,
          byteLength: bytes.byteLength,
          reason: `invalid_competition_html_bytes_${bytes.byteLength}`,
        };
      }

      return {
        ok: true,
        status: res.status,
        html,
        byteLength: bytes.byteLength,
        reason: 'ok',
      };
    }

    return {
      ok: false,
      status: null,
      html: '',
      byteLength: 0,
      reason: 'too_many_redirects',
    };
  };

  let lastResult = { ok: false, status: null, html: '', byteLength: 0, reason: 'unknown' };

  try {
    // 1. Intento directo siguiendo redirecciones y guardando JSESSIONID
    try {
      lastResult = await followWithCookies(initialUrl.toString(), `${initialUrl.origin}/`);
      if (lastResult.ok) {
        return lastResult.html;
      }
    } catch (err) {
      if (err?.name === 'AbortError') throw err;
      lastResult = {
        ok: false,
        status: null,
        html: '',
        byteLength: 0,
        reason: `network_error:${err?.cause?.code || err?.message || 'fetch_failed'}`,
      };
    }

    // 2. Handshake previo explícito contra Novanet NLogin para obtener Set-Cookie y reintentar
    try {
      await followWithCookies(`${initialUrl.origin}/pnfg/NPcd/NLogin`, `${initialUrl.origin}/`);
      if (cookieJar.size === 0) {
        await followWithCookies(`${initialUrl.origin}/pnfg/NLogin`, `${initialUrl.origin}/`);
      }

      const attempt2 = await followWithCookies(
        initialUrl.toString(),
        `${initialUrl.origin}/pnfg/NPcd/NLogin`
      );
      if (attempt2.ok) {
        return attempt2.html;
      }
      lastResult = attempt2;
    } catch (err) {
      if (err?.name === 'AbortError') throw err;
      lastResult = {
        ok: false,
        status: lastResult.status,
        html: '',
        byteLength: 0,
        reason: `handshake_error:${err?.cause?.code || err?.message || 'fetch_failed'}`,
      };
    }

    throw new FedProxyError(
      'La web federativa no devolvió datos válidos o rechazó la conexión directa. Puedes copiar y pegar el contenido manualmente en el cuadro de texto.',
      502,
      {
        upstreamStatus: lastResult.status,
        reason: lastResult.reason,
      }
    );
  } catch (err) {
    if (err instanceof FedProxyError) throw err;
    const isAbort = err?.name === 'AbortError';
    throw new FedProxyError(
      'La web de la competición no respondió a tiempo.',
      504,
      {
        upstreamStatus: lastResult.status,
        reason: isAbort ? 'upstream_timeout' : `unexpected_error:${err?.message || 'unknown'}`,
      }
    );
  } finally {
    clearTimeout(timer);
  }
}
