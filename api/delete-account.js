import { createClient } from '@supabase/supabase-js';

export const config = {
  maxDuration: 15,
};

function isAllowedCorsOrigin(origin) {
  if (!origin || typeof origin !== 'string') return false;
  try {
    const parsed = new URL(origin);
    const host = parsed.hostname.toLowerCase();
    if (parsed.protocol === 'https:') {
      return (
        host === 'ammanager.es' ||
        host === 'www.ammanager.es' ||
        host.endsWith('.ammanager.es') ||
        host.endsWith('.vercel.app')
      );
    }
    if (parsed.protocol === 'http:') {
      return host === 'localhost' || host === '127.0.0.1';
    }
    return false;
  } catch {
    return false;
  }
}

async function readJsonBody(req) {
  if (req.body && typeof req.body === 'object') {
    return req.body;
  }
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body);
    } catch {
      return null;
    }
  }
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > 8192) return null;
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    return null;
  }
}

/**
 * Vercel Serverless Function: POST /api/delete-account
 * Ejecuta el derecho de supresión real y atómico (Art. 17 RGPD):
 * verifica JWT del usuario, elimina sus registros de negocio, su perfil y su cuenta en auth.users.
 */
export default async function handler(req, res) {
  const origin = req.headers?.origin;
  res.setHeader('Vary', 'Origin');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Cache-Control', 'private, no-store, max-age=0');

  if (origin && isAllowedCorsOrigin(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  }

  if (req.method === 'OPTIONS') {
    res.statusCode = origin && !isAllowedCorsOrigin(origin) ? 403 : 204;
    res.end();
    return;
  }

  if (origin && !isAllowedCorsOrigin(origin)) {
    res.statusCode = 403;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: 'Origen no autorizado.' }));
    return;
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST, OPTIONS');
    res.statusCode = 405;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: 'Método no permitido.' }));
    return;
  }

  const authHeader = req.headers?.authorization || req.headers?.Authorization || '';
  const tokenMatch = /^Bearer\s+(.+)$/i.exec(String(authHeader).trim());
  const token = tokenMatch ? tokenMatch[1].trim() : '';
  if (!token) {
    res.statusCode = 401;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: 'Autenticación requerida para eliminar la cuenta.' }));
    return;
  }

  const body = await readJsonBody(req);
  if (!body || body.confirmText !== 'ELIMINAR') {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: 'Confirmación inválida. Debes confirmar exactamente con ELIMINAR.' }));
    return;
  }

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceRoleKey) {
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(
      JSON.stringify({
        error:
          'El borrado definitivo de cuenta en servidor aún no está configurado (falta SUPABASE_SERVICE_ROLE_KEY en Vercel).',
      })
    );
    return;
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  try {
    const {
      data: { user },
      error: authError,
    } = await supabaseAdmin.auth.getUser(token);

    if (authError || !user?.id) {
      res.statusCode = 401;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({ error: 'Sesión inválida o expirada. Vuelve a iniciar sesión e inténtalo de nuevo.' }));
      return;
    }

    const userId = user.id;

    // 1. Eliminar tablas de negocio asociadas al usuario
    const requiredDeletes = [
      { table: 'match_history', col: 'user_id' },
      { table: 'exercises', col: 'user_id' },
      { table: 'season_plan', col: 'user_id' },
      { table: 'teams', col: 'user_id' },
    ];

    for (const item of requiredDeletes) {
      const { error } = await supabaseAdmin.from(item.table).delete().eq(item.col, userId);
      if (error) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(
          JSON.stringify({
            error: `No se pudieron suprimir los registros en '${item.table}': ${error.message}`,
          })
        );
        return;
      }
    }

    // 2. Eliminar membresías de club y perfil si existen (tolerando tabla ausente antes de migración)
    const optionalDeletes = [
      { table: 'club_members', col: 'user_id' },
      { table: 'user_profiles', col: 'id' },
    ];

    for (const item of optionalDeletes) {
      const { error } = await supabaseAdmin.from(item.table).delete().eq(item.col, userId);
      if (error && error.code !== '42P01' && error.code !== 'PGRST205') {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(
          JSON.stringify({
            error: `No se pudieron suprimir los datos en '${item.table}': ${error.message}`,
          })
        );
        return;
      }
    }

    // 3. Eliminar cuenta definitiva en auth.users (Supabase Auth)
    const { error: deleteUserError } = await supabaseAdmin.auth.admin.deleteUser(userId);
    if (deleteUserError) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(
        JSON.stringify({
          error: `Se borraron los datos pero no se pudo eliminar la cuenta de autenticación: ${deleteUserError.message}`,
        })
      );
      return;
    }

    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(
      JSON.stringify({
        ok: true,
        deletedUserId: userId,
        deletedAt: new Date().toISOString(),
      })
    );
  } catch (err) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(
      JSON.stringify({
        error: err?.message || 'Error inesperado ejecutando la supresión completa de la cuenta.',
      })
    );
  }
}
