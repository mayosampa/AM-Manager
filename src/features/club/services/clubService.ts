import { supabase } from '../../../services/supabase';
import { requireAuthUserId } from '../../../services/authSession';
import { cacheService } from '../../../services/cacheService';
import type { ExerciseDTO, ExerciseVisibility } from '../../../infrastructure/database/db';
import { db } from '../../../services/db';
import {
  buildClubDashboardAnalytics,
  type ClubAgendaMatchItem,
  type ClubInspectorMatchItem,
  type ClubInspectorPlayerItem,
  type ClubInspectorSessionItem,
  type ClubTeamOverview,
  type CoachActivityStatus,
} from '../domain/clubAnalytics';

export type {
  ClubAgendaMatchItem,
  ClubInspectorMatchItem,
  ClubInspectorPlayerItem,
  ClubInspectorSessionItem,
  ClubTeamOverview,
  CoachActivityStatus,
};

export type ClubRole = 'owner' | 'coordinator' | 'coach' | 'analyst';

export interface ClubInfo {
  id: string;
  name: string;
  slug?: string | null;
  inviteCode?: string | null;
}

export interface ClubMemberItem {
  clubId: string;
  userId: string;
  role: ClubRole;
  createdAt?: string;
  fullName?: string;
  email?: string;
}

export interface ClubMembershipSnapshot {
  userId: string | null;
  club: ClubInfo | null;
  role: ClubRole | null;
  members: ClubMemberItem[];
}

export interface ClubDashboardSummary {
  teams: ClubTeamOverview[];
  upcomingMatches10d: ClubAgendaMatchItem[];
  nextFallbackMatch: ClubAgendaMatchItem | null;
  clubExercisesCount: number;
  totalPlayers: number;
  totalMatches: number;
  totalSessions: number;
}

const ROLE_LABELS: Record<ClubRole, string> = {
  owner: 'Propietario',
  coordinator: 'Coordinador',
  coach: 'Entrenador',
  analyst: 'Analista',
};

export function formatClubRoleLabel(role: ClubRole | null): string {
  return role ? ROLE_LABELS[role] || 'Entrenador' : 'Sin club';
}

const membershipListeners = new Set<() => void>();

export function subscribeClubMembershipChanges(listener: () => void): () => void {
  membershipListeners.add(listener);
  return () => membershipListeners.delete(listener);
}

export function notifyClubMembershipChanged(): void {
  membershipListeners.forEach(fn => {
    try {
      fn();
    } catch {
      // ignore listener errors
    }
  });
}

export async function getCurrentClubMembership(): Promise<ClubMembershipSnapshot> {
  let userId: string | null = null;
  try {
    userId = await requireAuthUserId();
  } catch {
    return { userId: null, club: null, role: null, members: [] };
  }

  const { data: myRows, error: memberErr } = await supabase
    .from('club_members')
    .select('club_id, user_id, role, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: true })
    .limit(1);

  if (memberErr || !myRows || myRows.length === 0) {
    return { userId, club: null, role: null, members: [] };
  }

  const myRow = myRows[0];
  const clubId = myRow.club_id as string;

  const [{ data: clubRow }, rpcMembersRes] = await Promise.all([
    supabase.from('clubs').select('*').eq('id', clubId).maybeSingle(),
    supabase.rpc('get_club_members_with_profiles', { p_club_id: clubId }),
  ]);

  const club: ClubInfo | null = clubRow
    ? {
        id: clubRow.id,
        name: clubRow.name,
        slug: clubRow.slug ?? null,
        inviteCode: clubRow.invite_code ?? clubRow.slug ?? null,
      }
    : { id: clubId, name: 'Mi Club', slug: null, inviteCode: null };

  let members: ClubMemberItem[] = [];
  if (!rpcMembersRes.error && Array.isArray(rpcMembersRes.data) && rpcMembersRes.data.length > 0) {
    members = rpcMembersRes.data.map((r: any) => ({
      clubId,
      userId: r.user_id,
      role: (r.role || 'coach') as ClubRole,
      createdAt: r.joined_at,
      fullName: r.full_name ? String(r.full_name).trim() : undefined,
      email: r.email ? String(r.email).trim() : undefined,
    }));
  } else {
    const { data: fallbackRows } = await supabase
      .from('club_members')
      .select('club_id, user_id, role, created_at')
      .eq('club_id', clubId)
      .order('created_at', { ascending: true });

    members = (fallbackRows || []).map(r => ({
      clubId: r.club_id,
      userId: r.user_id,
      role: (r.role || 'coach') as ClubRole,
      createdAt: r.created_at,
    }));
  }

  return {
    userId,
    club,
    role: (myRow.role || 'coach') as ClubRole,
    members,
  };
}

export async function joinClubByCode(rawCode: string): Promise<ClubMembershipSnapshot> {
  const code = rawCode.trim();
  if (!code) {
    throw new Error('Introduce un código de invitación válido.');
  }

  const userId = await requireAuthUserId();

  // Intentar firma RPC canónica y posibles variantes de parámetro en SQL
  const attempts: Array<Record<string, string>> = [{ p_code: code }, { invite_code: code }, { code }];
  let rpcSucceeded = false;
  let lastError: any = null;

  for (const params of attempts) {
    const { error } = await supabase.rpc('join_club_by_code', params);
    if (!error) {
      rpcSucceeded = true;
      break;
    }
    lastError = error;
    const msg = String(error.message || '').toLowerCase();
    const isParamMismatch = error.code === 'PGRST202' && msg.includes('join_club_by_code');
    if (!isParamMismatch) {
      break;
    }
  }

  if (!rpcSucceeded) {
    const msg = String(lastError?.message || '');
    if (lastError?.code === 'PGRST202' || msg.includes('Could not find the function')) {
      throw new Error(
        'La función segura `join_club_by_code` aún no está desplegada en Supabase. Ejecuta la migración de códigos de club en el SQL Editor.'
      );
    }
    throw new Error(msg || 'Código de invitación no válido o sin permisos para unirte.');
  }

  const snapshot = await getCurrentClubMembership();
  if (snapshot.club?.id) {
    // Vincular filas personales previas sin club_id al club recién unido (best-effort)
    const cid = snapshot.club.id;
    await Promise.all([
      supabase.from('teams').update({ club_id: cid }).eq('user_id', userId).is('club_id', null),
      supabase.from('match_history').update({ club_id: cid }).eq('user_id', userId).is('club_id', null),
      supabase.from('season_plan').update({ club_id: cid }).eq('user_id', userId).is('club_id', null),
      supabase.from('exercises').update({ club_id: cid }).eq('user_id', userId).is('club_id', null),
    ]).catch(() => {});
  }

  cacheService.remove('teams');
  cacheService.remove('exercises');
  notifyClubMembershipChanged();
  return snapshot;
}

export async function updateClubInviteCode(clubId: string, nextCode: string): Promise<string> {
  const cleaned = nextCode.trim().toUpperCase();
  if (cleaned.length < 4) {
    throw new Error('El código de invitación debe tener al menos 4 caracteres.');
  }
  const { error } = await supabase.from('clubs').update({ invite_code: cleaned }).eq('id', clubId);
  if (error) {
    if (String(error.message || '').includes('invite_code')) {
      throw new Error('La columna `invite_code` aún no existe en `public.clubs`. Ejecuta el SQL de códigos de club.');
    }
    throw new Error(error.message || 'No se pudo actualizar el código de invitación.');
  }
  notifyClubMembershipChanged();
  return cleaned;
}

export async function regenerateClubInviteCode(clubId: string): Promise<string> {
  const { data, error } = await supabase.rpc('regenerate_club_invite_code', { p_club_id: clubId });
  if (error) {
    throw new Error(error.message || 'No se pudo regenerar el código de invitación.');
  }
  const nextCode =
    typeof data === 'string'
      ? data.trim()
      : String((data as { invite_code?: string } | null)?.invite_code || '').trim();
  if (!nextCode) {
    throw new Error('No se recibió un nuevo código de invitación desde el servidor.');
  }
  notifyClubMembershipChanged();
  return nextCode;
}

export async function manageClubMember(params: {
  clubId: string;
  targetUserId: string;
  action: 'role' | 'remove';
  newRole?: 'coordinator' | 'coach' | 'analyst';
}): Promise<void> {
  const currentUserId = await requireAuthUserId();
  if (params.targetUserId === currentUserId) {
    throw new Error('No puedes modificar ni revocar tu propia sesión desde este panel.');
  }

  const { error } = await supabase.rpc('manage_club_member', {
    p_club_id: params.clubId,
    p_target_user_id: params.targetUserId,
    p_action: params.action,
    p_new_role: params.action === 'role' ? params.newRole ?? null : null,
  });

  if (error) {
    throw new Error(error.message || 'No se pudo gestionar el miembro del club.');
  }

  notifyClubMembershipChanged();
}

export async function updateExerciseVisibility(
  exercise: ExerciseDTO,
  visibility: ExerciseVisibility,
  clubId: string | null,
  authorName?: string
): Promise<ExerciseDTO> {
  const userId = await requireAuthUserId();
  const resolvedClubId = visibility === 'club' ? clubId : null;
  if (visibility === 'club' && !resolvedClubId) {
    throw new Error('Debes pertenecer a un club para compartir tareas en Mi Club.');
  }
  const updated: ExerciseDTO = {
    ...exercise,
    ownerUserId: exercise.ownerUserId || userId,
    visibility,
    clubId: resolvedClubId,
    authorName: visibility === 'club' ? authorName || exercise.authorName || 'Cuerpo Técnico' : exercise.authorName,
  };
  await db.saveExercise(updated);
  return updated;
}

/**
 * Centro de control de solo lectura para Coordinadores / Propietarios del club.
 */
export async function getClubDashboardSummary(
  clubId: string,
  members?: ClubMemberItem[]
): Promise<ClubDashboardSummary> {
  const [{ data: teamsRows }, { data: matchRows }, { data: planRows }, { data: exRows }] = await Promise.all([
    supabase.from('teams').select('id, name, modality, players, active_call_up, user_id, club_id').eq('club_id', clubId),
    supabase.from('match_history').select('id, team_id, data').eq('club_id', clubId),
    supabase.from('season_plan').select('id, data').eq('club_id', clubId),
    supabase.from('exercises').select('id, visibility').eq('club_id', clubId).eq('visibility', 'club'),
  ]);

  const analytics = buildClubDashboardAnalytics({
    teamRows: teamsRows || [],
    matchRows: matchRows || [],
    planRows: planRows || [],
    members,
  });

  return {
    teams: analytics.teams,
    upcomingMatches10d: analytics.upcomingMatches10d,
    nextFallbackMatch: analytics.nextFallbackMatch,
    clubExercisesCount: (exRows || []).length,
    totalPlayers: analytics.totalPlayers,
    totalMatches: analytics.totalMatches,
    totalSessions: analytics.totalSessions,
  };
}
