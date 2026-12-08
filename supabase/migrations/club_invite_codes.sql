-- =============================================================================
-- AM Manager — Migración opcional para Códigos de Invitación de Club (`join_club_by_code`)
-- =============================================================================
-- Ejecuta este script en el SQL Editor de Supabase si `public.clubs.invite_code`
-- o la función RPC `public.join_club_by_code` aún no existen en tu proyecto.
-- =============================================================================

BEGIN;

ALTER TABLE IF EXISTS public.clubs
  ADD COLUMN IF NOT EXISTS invite_code text UNIQUE;

CREATE OR REPLACE FUNCTION public.join_club_by_code(p_code text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_club_id uuid;
  v_clean text := upper(trim(coalesce(p_code, '')));
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Inicia sesión para unirte a un club.' USING ERRCODE = '42501';
  END IF;

  IF length(v_clean) < 4 THEN
    RAISE EXCEPTION 'Código de invitación inválido.' USING ERRCODE = '22023';
  END IF;

  SELECT id INTO v_club_id
  FROM public.clubs
  WHERE upper(trim(coalesce(invite_code, ''))) = v_clean
     OR upper(trim(coalesce(slug, ''))) = v_clean
  LIMIT 1;

  IF v_club_id IS NULL THEN
    RAISE EXCEPTION 'No existe ningún club con ese código de invitación.' USING ERRCODE = 'P0002';
  END IF;

  INSERT INTO public.club_members (club_id, user_id, role)
  VALUES (v_club_id, auth.uid(), 'coach')
  ON CONFLICT (club_id, user_id) DO NOTHING;

  RETURN v_club_id;
END;
$$;

REVOKE ALL ON FUNCTION public.join_club_by_code(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.join_club_by_code(text) TO authenticated;

COMMIT;
