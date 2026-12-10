import { supabase } from '../../../services/supabase';
import {
  syncUserProfileFromAuthUser,
  type CoachRole,
  type MainCategory,
} from '../../../services/userProfileService';
import {
  CURRENT_DPA_VERSION,
  LEGAL_VERSION,
} from '../../legal/components/LegalModals';

export interface RegisterAccountInput {
  email: string;
  password: string;
  fullName: string;
  birthYear: string;
  clubName: string;
  province: string;
  coachRole: CoachRole;
  mainCategory: MainCategory;
  acceptedLegal: boolean;
  declaredClubAuth: boolean;
}

export interface RegisterAccountResult {
  error?: string;
  notice?: string;
  signedIn?: boolean;
}

export async function registerCoachOrClubAccount(
  input: RegisterAccountInput
): Promise<RegisterAccountResult> {
  const fullName = input.fullName.trim();
  const clubName = input.clubName.trim();

  if (!fullName) return { error: 'Introduce tu nombre y apellidos para completar el alta.' };
  if (input.password.length < 8) return { error: 'La contraseña debe tener al menos 8 caracteres.' };
  if (input.coachRole === 'coordinador' && !clubName) {
    return { error: 'Introduce el nombre del club para crear un perfil de Coordinación / Club.' };
  }
  if (!input.acceptedLegal) {
    return { error: 'Debes aceptar las Condiciones de Uso, la Política de Privacidad y el Contrato de Encargo (DPA).' };
  }
  if (!input.declaredClubAuth) {
    return { error: 'Debes confirmar la autorización del club y cumplimiento del Art. 7 LOPDGDD sobre menores.' };
  }

  const parsedYear = input.birthYear.trim() ? Number(input.birthYear.trim()) : null;
  if (parsedYear !== null && (!Number.isInteger(parsedYear) || parsedYear < 1940 || parsedYear > 2010)) {
    return { error: 'El año de nacimiento debe situarse entre 1940 y 2010.' };
  }

  try {
    const acceptedAt = new Date().toISOString();
    const { data, error: signUpErr } = await supabase.auth.signUp({
      email: input.email.trim(),
      password: input.password,
      options: {
        emailRedirectTo: window.location.origin,
        data: {
          full_name: fullName,
          birth_year: parsedYear,
          club_name: clubName,
          coach_role: input.coachRole,
          main_category: input.mainCategory,
          province: input.province.trim(),
          accepted_terms_at: acceptedAt,
          terms_version: LEGAL_VERSION,
          club_authorization_declared: true,
          minors_consent_declared: true,
          dpa_version: CURRENT_DPA_VERSION,
          dpa_accepted_at: acceptedAt,
        },
      },
    });
    if (signUpErr) return { error: signUpErr.message };
    if (data?.user && data?.session) {
      await syncUserProfileFromAuthUser(data.user);
      return { signedIn: true };
    }
    return { notice: 'Cuenta creada correctamente. Revisa tu correo electrónico para confirmar el acceso.' };
  } catch {
    return { error: 'Ocurrió un error inesperado al crear la cuenta.' };
  }
}
