import { supabase } from '../../../services/supabase';
import {
  performCleanLogout,
  purgeLocalSensitiveCaches,
  requireAuthUserId,
} from '../../../services/authSession';

export interface GdprExportBundle {
  exportedAt: string;
  formatVersion: '1.1';
  platform: string;
  gdprBasis: string;
  account: {
    id: string;
    email: string | null;
    metadata: Record<string, any>;
  };
  data: {
    user_profile: Record<string, any> | null;
    teams: any[];
    match_history: any[];
    exercises: any[];
    season_plan: any[];
  };
}

/**
 * Comprueba si el usuario pertenece a un club multiusuario (`club_members`) con más de 1 miembro
 * o con rol de coordinación/propiedad para mostrar avisos informativos sobre datos compartidos.
 * Nunca utiliza bypass global ni hardcodes de clubes concretos.
 */
export async function checkIsMultiUserClubMember(): Promise<boolean> {
  try {
    const userId = await requireAuthUserId();
    const { data: memberships, error } = await supabase
      .from('club_members')
      .select('club_id, role')
      .eq('user_id', userId);

    if (error || !Array.isArray(memberships) || memberships.length === 0) {
      return false;
    }

    for (const m of memberships) {
      const { count } = await supabase
        .from('club_members')
        .select('user_id', { count: 'exact', head: true })
        .eq('club_id', m.club_id);
      if ((count ?? 0) > 1 || m.role === 'owner' || m.role === 'coordinator') {
        return true;
      }
    }
    return false;
  } catch {
    return false;
  }
}

/**
 * Exporta todos los datos del usuario autenticado (incluyendo `user_profiles`)
 * en formato JSON (Art. 20 RGPD - Portabilidad).
 */
export async function exportAllUserDataAsJson(): Promise<GdprExportBundle> {
  const userId = await requireAuthUserId();
  const { data: userData } = await supabase.auth.getUser();

  const [profileRes, teamsRes, matchesRes, exercisesRes, planRes] = await Promise.all([
    supabase.from('user_profiles').select('*').eq('id', userId).maybeSingle(),
    supabase.from('teams').select('*'),
    supabase.from('match_history').select('*'),
    supabase.from('exercises').select('*'),
    supabase.from('season_plan').select('*'),
  ]);

  if (teamsRes.error) throw new Error(`Error exportando equipos: ${teamsRes.error.message}`);
  if (matchesRes.error) throw new Error(`Error exportando historial: ${matchesRes.error.message}`);
  if (exercisesRes.error) throw new Error(`Error exportando ejercicios: ${exercisesRes.error.message}`);
  if (planRes.error) throw new Error(`Error exportando planificación: ${planRes.error.message}`);

  const bundle: GdprExportBundle = {
    exportedAt: new Date().toISOString(),
    formatVersion: '1.1',
    platform: 'AM Manager (ammanager.es)',
    gdprBasis: 'Derecho a la portabilidad de los datos (Art. 20 RGPD)',
    account: {
      id: userId,
      email: userData?.user?.email ?? null,
      metadata: userData?.user?.user_metadata ?? {},
    },
    data: {
      user_profile: profileRes.error ? null : profileRes.data ?? null,
      teams: teamsRes.data || [],
      match_history: matchesRes.data || [],
      exercises: exercisesRes.data || [],
      season_plan: planRes.data || [],
    },
  };

  const json = JSON.stringify(bundle, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const dateTag = new Date().toISOString().slice(0, 10);
  const a = document.createElement('a');
  a.href = url;
  a.setAttribute('download', `am-manager-rgpd-export-${dateTag}.json`);
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);

  return bundle;
}

/**
 * Ejecuta la supresión completa (Art. 17 RGPD) llamando al endpoint autenticado `/api/delete-account`:
 * borra datos de negocio, membresías, `user_profiles` y el registro `auth.users`,
 * purga cachés locales y cierra la sesión local.
 */
export async function deleteAllUserDataAndLogout(): Promise<void> {
  await requireAuthUserId();
  const {
    data: { session },
  } = await supabase.auth.getSession();

  const accessToken = session?.access_token;
  if (!accessToken) {
    throw new Error('Sesión no autenticada. Inicia sesión nuevamente para eliminar tu cuenta.');
  }

  const res = await fetch('/api/delete-account', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ confirmText: 'ELIMINAR' }),
  });

  if (!res.ok) {
    const errPayload = await res.json().catch(() => null);
    throw new Error(
      errPayload?.error ||
        `No se pudo completar la eliminación de la cuenta (código ${res.status}).`
    );
  }

  await purgeLocalSensitiveCaches();
  try {
    await supabase.auth.signOut({ scope: 'local' });
  } catch {
    // La cuenta ya fue eliminada en auth.users; limpiamos sesión local igualmente
    await performCleanLogout().catch(() => {});
  }
}
