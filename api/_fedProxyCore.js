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

import https from 'node:https';
import zlib from 'node:zlib';

const ALLOWED_PAGE = /^\/pnfg\/NPcd\/NFG_(VisCalendario_Vis|CmpJornada|VisClasificacion|CmpClasificacion)$/i;
const ALLOWED_REDIRECT_PAGE = /^\/pnfg\/(NPcd\/NFG_(VisCalendario_Vis|CmpJornada|VisClasificacion|CmpClasificacion)|NPcd\/NLogin|NLogin|NPcd\/NFG_Inicio|)$/i;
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
  const normalized = String(charset || '').toLowerCase();
  if (normalized.includes('utf-8') || normalized.includes('utf8')) {
    try {
      return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    } catch {
      // El relay o servidor declaró utf-8 pero envió bytes ISO-8859-1/Latin1
    }
  } else {
    // Aun sin cabecera UTF-8, probar si la carga ya vino transcodificada a UTF-8 válido
    try {
      const utf8Text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
      if (/[^\x00-\x7f]/.test(utf8Text)) {
        return utf8Text;
      }
    } catch {
      // Contiene bytes 0x80..0xFF de ISO-8859-1/15 -> decodificar abajo
    }
  }

  const candidates = [normalized || 'iso-8859-15', normalized.startsWith('iso-8859') ? 'latin1' : 'iso-8859-15', 'latin1', 'utf-8'];
  for (const enc of candidates) {
    try {
      return new TextDecoder(enc).decode(bytes);
    } catch {
      // probar siguiente codificación
    }
  }
  return new TextDecoder().decode(bytes);
}

function isValidCompetitionHtml(text) {
  if (!text || text.trim().length < 500) return false;
  if (text.includes('No se ha aceptado el cookie')) return false;
  return /<table|font_widgetL|anchogoles/i.test(text);
}

function decompressBody(buf, encodingHeader) {
  const enc = String(encodingHeader || '').toLowerCase();
  try {
    if (enc.includes('gzip')) return new Uint8Array(zlib.gunzipSync(buf));
    if (enc.includes('deflate')) return new Uint8Array(zlib.inflateSync(buf));
    if (enc.includes('br') && typeof zlib.brotliDecompressSync === 'function') {
      return new Uint8Array(zlib.brotliDecompressSync(buf));
    }
  } catch {
    // devolver bytes originales si el servidor declaró encoding sin comprimir
  }
  return new Uint8Array(buf);
}

function httpsGetIPv4(urlStr, headers, timeoutMs) {
  return new Promise((resolve, reject) => {
    const parsed = new URL(urlStr);
    const req = https.request(
      {
        protocol: parsed.protocol,
        hostname: parsed.hostname,
        port: 443,
        path: `${parsed.pathname}${parsed.search}`,
        method: 'GET',
        family: 4,
        insecureHTTPParser: true,
        rejectUnauthorized: true,
        headers,
      },
      res => {
        const declaredLen = Number(res.headers['content-length'] || 0);
        if (declaredLen > MAX_BYTES) {
          req.destroy();
          resolve({
            status: res.statusCode || 502,
            tooLarge: declaredLen,
            getHeader: name => {
              const val = res.headers[name.toLowerCase()];
              return Array.isArray(val) ? val.join(', ') : val || null;
            },
            getSetCookies: () => {
              const sc = res.headers['set-cookie'];
              return Array.isArray(sc) ? sc : sc ? [sc] : [];
            },
            bytes: new Uint8Array(0),
          });
          return;
        }

        const chunks = [];
        let total = 0;
        res.on('data', chunk => {
          total += chunk.length;
          if (total > MAX_BYTES) {
            req.destroy(new Error(`response_too_large:${total}`));
            return;
          }
          chunks.push(chunk);
        });
        res.on('end', () => {
          const rawBuf = Buffer.concat(chunks);
          const bytes =
            (res.statusCode || 0) >= 300 && (res.statusCode || 0) < 400
              ? new Uint8Array(0)
              : decompressBody(rawBuf, res.headers['content-encoding']);
          resolve({
            status: res.statusCode || 502,
            getHeader: name => {
              const val = res.headers[name.toLowerCase()];
              return Array.isArray(val) ? val.join(', ') : val || null;
            },
            getSetCookies: () => {
              const sc = res.headers['set-cookie'];
              return Array.isArray(sc) ? sc : sc ? [sc] : [];
            },
            bytes,
          });
        });
      }
    );

    req.setTimeout(Math.max(1500, timeoutMs), () => {
      const err = new Error('upstream_timeout');
      err.name = 'AbortError';
      req.destroy(err);
    });
    req.on('error', reject);
    req.end();
  });
}

async function rawHttpGet(urlStr, headers, deadlineAt, signal) {
  const extractFetchSetCookies = hdrs => {
    if (typeof hdrs.getSetCookie === 'function') return hdrs.getSetCookie();
    const single = hdrs.get('set-cookie');
    return single ? single.split(/,(?=\s*[A-Za-z0-9_\-]+=)/) : [];
  };

  try {
    const res = await fetch(urlStr, {
      method: 'GET',
      redirect: 'manual',
      signal,
      headers,
    });

    if (res.status !== 403 && res.status !== 502 && res.status !== 503) {
      const declaredLen = Number(res.headers.get('content-length') || 0);
      if (declaredLen > MAX_BYTES) {
        await res.arrayBuffer().catch(() => {});
        return {
          status: res.status,
          tooLarge: declaredLen,
          getHeader: name => res.headers.get(name),
          getSetCookies: () => extractFetchSetCookies(res.headers),
          bytes: new Uint8Array(0),
        };
      }
      const bytes =
        res.status >= 300 && res.status < 400
          ? (await res.arrayBuffer().catch(() => {}), new Uint8Array(0))
          : new Uint8Array(await res.arrayBuffer());
      return {
        status: res.status,
        getHeader: name => res.headers.get(name),
        getSetCookies: () => extractFetchSetCookies(res.headers),
        bytes,
      };
    }

    await res.arrayBuffer().catch(() => {});
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    // Fallback automático por IPv4 + node:https ante fallos IPv6/undici en Vercel
  }

  return await httpsGetIPv4(urlStr, headers, deadlineAt - Date.now());
}

async function fetchViaOwnRelay(targetUrlStr, deadlineAt, signal) {
  const rawRelay = String(process.env.FED_RELAY_URL || '').trim();
  if (!rawRelay) return null;

  let relayEndpoint;
  try {
    const base = rawRelay.replace(/\/+$/, '');
    relayEndpoint = `${base}/?url=${encodeURIComponent(targetUrlStr)}`;
    new URL(relayEndpoint);
  } catch {
    return {
      ok: false,
      status: null,
      html: '',
      byteLength: 0,
      reason: 'invalid_fed_relay_url',
    };
  }

  const relaySecret = String(process.env.FED_RELAY_SECRET || '').trim();
  const headers = {
    Accept:
      'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
    'Accept-Language': 'es-ES,es;q=0.9,en;q=0.8',
    ...(relaySecret ? { 'x-relay-secret': relaySecret } : {}),
  };

  try {
    const remainingMs = Math.max(1500, deadlineAt - Date.now());
    const controller = new AbortController();
    const relayTimer = setTimeout(() => controller.abort(), remainingMs);
    const onParentAbort = () => controller.abort();
    if (signal) {
      if (signal.aborted) controller.abort();
      else signal.addEventListener('abort', onParentAbort, { once: true });
    }

    let res;
    try {
      res = await fetch(relayEndpoint, {
        method: 'GET',
        redirect: 'follow',
        signal: controller.signal,
        headers,
      });
    } finally {
      clearTimeout(relayTimer);
      if (signal) signal.removeEventListener('abort', onParentAbort);
    }

    const declaredLen = Number(res.headers.get('content-length') || 0);
    if (declaredLen > MAX_BYTES) {
      await res.arrayBuffer().catch(() => {});
      return {
        ok: false,
        status: res.status,
        html: '',
        byteLength: declaredLen,
        reason: `relay_response_too_large:${declaredLen}`,
      };
    }

    const bytes = new Uint8Array(await res.arrayBuffer());
    if (bytes.byteLength > MAX_BYTES) {
      return {
        ok: false,
        status: res.status,
        html: '',
        byteLength: bytes.byteLength,
        reason: `relay_response_too_large:${bytes.byteLength}`,
      };
    }

    const html = decodeBytes(bytes, detectCharset(res.headers.get('content-type'), bytes));

    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        html,
        byteLength: bytes.byteLength,
        reason: `relay_http_${res.status}`,
      };
    }

    if (html.includes('No se ha aceptado el cookie')) {
      return {
        ok: false,
        status: res.status,
        html,
        byteLength: bytes.byteLength,
        reason: 'relay_cookie_not_accepted',
      };
    }

    if (bytes.byteLength === 0) {
      return {
        ok: false,
        status: res.status,
        html: '',
        byteLength: 0,
        reason: 'relay_empty_body_0_bytes',
      };
    }

    if (!isValidCompetitionHtml(html)) {
      return {
        ok: false,
        status: res.status,
        html,
        byteLength: bytes.byteLength,
        reason: `relay_invalid_competition_html_bytes_${bytes.byteLength}`,
      };
    }

    return {
      ok: true,
      status: res.status,
      html,
      byteLength: bytes.byteLength,
      reason: 'relay_ok',
    };
  } catch (err) {
    if (err?.name === 'AbortError' && signal?.aborted) throw err;
    return {
      ok: false,
      status: null,
      html: '',
      byteLength: 0,
      reason: `relay_network_error:${err?.cause?.code || err?.code || err?.message || 'fetch_failed'}`,
    };
  }
}

/**
 * Descarga la página validada manteniendo una jarra de cookies en memoria durante el apretón de manos
 * Novanet (`302 -> /pnfg/NLogin -> 302 -> NFG_...` o handshake explícito en portada / NLogin)
 * y, si el origen bloquea o devuelve cuerpo vacío desde Vercel, reintenta a través de
 * `process.env.FED_RELAY_URL` (Cloudflare Worker propio sobre URL ya validada en lista blanca).
 */
export async function fetchFederationPage(raw) {
  const initialUrl = validateFederationUrl(raw);
  const controller = new AbortController();
  const deadlineAt = Date.now() + TIMEOUT_MS;
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  const baseDomain = initialUrl.hostname.toLowerCase().replace(/^www\./, '');

  const cookieJar = new Map();
  const storeCookies = list => {
    for (const sc of list) {
      const firstPart = String(sc || '').split(';')[0];
      const eqIdx = firstPart.indexOf('=');
      if (eqIdx > 0) {
        const k = firstPart.slice(0, eqIdx).trim();
        const v = firstPart.slice(eqIdx + 1).trim();
        if (k) cookieJar.set(k, v);
      }
    }
  };

  const buildHeaders = (referer, isInitialEntry) => {
    const cookieStr = Array.from(cookieJar.entries())
      .map(([k, v]) => `${k}=${v}`)
      .join('; ');
    return {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      Accept:
        'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
      'Accept-Language': 'es-ES,es;q=0.9,en;q=0.8',
      'Accept-Encoding': 'gzip, deflate, br',
      Referer: referer || `${initialUrl.origin}/`,
      'Upgrade-Insecure-Requests': '1',
      'Sec-Fetch-Dest': 'document',
      'Sec-Fetch-Mode': 'navigate',
      'Sec-Fetch-Site': isInitialEntry ? 'none' : 'same-origin',
      'Sec-Fetch-User': '?1',
      'Sec-Ch-Ua': '"Google Chrome";v="131", "Chromium";v="131", "Not_A Brand";v="24"',
      'Sec-Ch-Ua-Mobile': '?0',
      'Sec-Ch-Ua-Platform': '"Windows"',
      ...(cookieStr ? { Cookie: cookieStr } : {}),
    };
  };

  const isAllowedRedirectTarget = (nextUrl, isHandshake) => {
    const nextHost = nextUrl.hostname.toLowerCase();
    const sameFederationDomain =
      ALLOWED_HOSTS.has(nextHost) && nextHost.replace(/^www\./, '') === baseDomain;
    if (nextUrl.protocol !== 'https:' || nextUrl.port !== '' || !sameFederationDomain) {
      return false;
    }
    if (ALLOWED_REDIRECT_PAGE.test(nextUrl.pathname)) return true;
    if (isHandshake && (nextUrl.pathname === '/' || /^\/es\/?$/i.test(nextUrl.pathname))) {
      return true;
    }
    return false;
  };

  const followWithCookies = async (startUrl, initialReferer, { isHandshake = false } = {}) => {
    let currentUrl = startUrl;
    let currentReferer = initialReferer || `${initialUrl.origin}/`;

    for (let hop = 0; hop < 6; hop++) {
      const res = await rawHttpGet(
        currentUrl,
        buildHeaders(currentReferer, hop === 0 && isHandshake && cookieJar.size === 0),
        deadlineAt,
        controller.signal
      );

      storeCookies(res.getSetCookies());

      if (res.status >= 300 && res.status < 400) {
        const loc = res.getHeader('location');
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
            reason: 'invalid_redirect_location',
          };
        }
        if (!isAllowedRedirectTarget(nextUrl, isHandshake)) {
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

      if (res.tooLarge) {
        return {
          ok: false,
          status: res.status,
          html: '',
          byteLength: res.tooLarge,
          reason: `response_too_large:${res.tooLarge}`,
        };
      }

      const bytes = res.bytes;
      if (bytes.byteLength > MAX_BYTES) {
        return {
          ok: false,
          status: res.status,
          html: '',
          byteLength: bytes.byteLength,
          reason: `response_too_large:${bytes.byteLength}`,
        };
      }

      const html = decodeBytes(bytes, detectCharset(res.getHeader('content-type'), bytes));

      if (res.status < 200 || res.status >= 300) {
        return {
          ok: false,
          status: res.status,
          html,
          byteLength: bytes.byteLength,
          reason: `upstream_http_${res.status}`,
        };
      }

      if (isHandshake) {
        return {
          ok: true,
          status: res.status,
          html: '',
          byteLength: bytes.byteLength,
          reason: 'handshake_ok',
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

  let attempt1 = { ok: false, status: null, html: '', byteLength: 0, reason: 'unknown' };
  let relayAttempt = null;
  let attempt2 = null;

  try {
    // 1. Intento directo siguiendo redirecciones Novanet y almacenando JSESSIONID
    try {
      attempt1 = await followWithCookies(initialUrl.toString(), `${initialUrl.origin}/`, {
        isHandshake: false,
      });
      if (attempt1.ok) {
        return attempt1.html;
      }
    } catch (err) {
      if (err?.name === 'AbortError') throw err;
      attempt1 = {
        ok: false,
        status: null,
        html: '',
        byteLength: 0,
        reason: `network_error:${err?.cause?.code || err?.code || err?.message || 'fetch_failed'}`,
      };
    }

    // 2. Relay propio configurado (`FED_RELAY_URL`) cuando directo falla por 0 bytes, 403, 502 o red
    if (String(process.env.FED_RELAY_URL || '').trim()) {
      relayAttempt = await fetchViaOwnRelay(initialUrl.toString(), deadlineAt, controller.signal);
      if (relayAttempt?.ok) {
        return relayAttempt.html;
      }
    }

    // 3. Handshake previo explícito (portada + Novanet NLogin) para capturar cookies y reintentar
    try {
      await followWithCookies(`${initialUrl.origin}/`, `${initialUrl.origin}/`, {
        isHandshake: true,
      }).catch(() => {});
      await followWithCookies(`${initialUrl.origin}/pnfg/NLogin`, `${initialUrl.origin}/`, {
        isHandshake: true,
      }).catch(() => {});
      await followWithCookies(
        `${initialUrl.origin}/pnfg/NPcd/NLogin`,
        `${initialUrl.origin}/pnfg/NLogin`,
        { isHandshake: true }
      ).catch(() => {});

      attempt2 = await followWithCookies(
        initialUrl.toString(),
        `${initialUrl.origin}/pnfg/NPcd/NLogin`,
        { isHandshake: false }
      );
      if (attempt2.ok) {
        return attempt2.html;
      }
    } catch (err) {
      if (err?.name === 'AbortError') throw err;
      attempt2 = {
        ok: false,
        status: attempt1.status,
        html: '',
        byteLength: 0,
        reason: `handshake_error:${err?.cause?.code || err?.code || err?.message || 'fetch_failed'}`,
      };
    }

    const finalStatus = relayAttempt?.status ?? attempt2?.status ?? attempt1.status ?? null;
    const finalReason = [
      attempt1.reason,
      relayAttempt ? `relay:${relayAttempt.reason}` : null,
      attempt2 ? `hs:${attempt2.reason}` : null,
    ]
      .filter(Boolean)
      .join('->');

    throw new FedProxyError(
      'La web federativa no devolvió datos válidos o rechazó la conexión directa. Puedes copiar y pegar el contenido manualmente.',
      502,
      {
        upstreamStatus: finalStatus,
        reason: finalReason,
      }
    );
  } catch (err) {
    if (err instanceof FedProxyError) throw err;
    const isAbort = err?.name === 'AbortError';
    throw new FedProxyError(
      'La web de la competición no respondió a tiempo.',
      504,
      {
        upstreamStatus: relayAttempt?.status ?? attempt2?.status ?? attempt1.status ?? null,
        reason: isAbort ? 'upstream_timeout' : `unexpected_error:${err?.message || 'unknown'}`,
      }
    );
  } finally {
    clearTimeout(timer);
  }
}
