-- =============================================================================
-- AM Manager — Script Definitivo de Seguridad Multi-Tenant y RLS por Club
-- =============================================================================
-- Propósito:
--   1. Eliminar cualquier bypass global (`is_founder_staff()`) y sustituirlo por
--      aislamiento estricto basado en `user_id = auth.uid()` + pertenencia a club
--      (`public.clubs` y `public.club_members`).
--   2. Permitir el acceso compartido legítimo (entrenadores/coordinadores del mismo
--      club) exclusivamente sobre registros cuyo `club_id` coincida con su club.
--   3. Bloquear completamente el acceso anónimo (`anon` / `public`).
--   4. Añadir columnas de auditoría legal (autorización de club, menores, DPA)
--      en `public.user_profiles`.
--
-- INSTRUCCIÓN PREVIA ANTES DE EJECUTAR EN SUPABASE SQL EDITOR:
--   Si deseas crear/vincular automáticamente el club fundador (C.D. Álora),
--   sustituye en el bloque final (Sección 8) los correos de ejemplo por los
--   correos verificados reales en `auth.users`.
-- =============================================================================

BEGIN;

-- -----------------------------------------------------------------------------
-- 1. Tablas multi-tenant por Club (`clubs` y `club_members`)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.clubs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text UNIQUE,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.club_members (
  club_id uuid NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'coach' CHECK (role IN ('owner', 'coordinator', 'coach', 'analyst')),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (club_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_club_members_user_id ON public.club_members(user_id);
CREATE INDEX IF NOT EXISTS idx_club_members_club_id ON public.club_members(club_id);

-- -----------------------------------------------------------------------------
-- 2. Columnas `user_id`, `club_id` y `visibility` en tablas de negocio
-- -----------------------------------------------------------------------------
ALTER TABLE IF EXISTS public.teams
  ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE DEFAULT auth.uid(),
  ADD COLUMN IF NOT EXISTS club_id uuid REFERENCES public.clubs(id) ON DELETE SET NULL;

ALTER TABLE IF EXISTS public.match_history
  ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE DEFAULT auth.uid(),
  ADD COLUMN IF NOT EXISTS club_id uuid REFERENCES public.clubs(id) ON DELETE SET NULL;

ALTER TABLE IF EXISTS public.exercises
  ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE DEFAULT auth.uid(),
  ADD COLUMN IF NOT EXISTS club_id uuid REFERENCES public.clubs(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS visibility text NOT NULL DEFAULT 'private';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'exercises_visibility_check'
      AND conrelid = 'public.exercises'::regclass
  ) THEN
    ALTER TABLE public.exercises
      ADD CONSTRAINT exercises_visibility_check CHECK (visibility IN ('private', 'club'));
  END IF;
END $$;

ALTER TABLE IF EXISTS public.season_plan
  ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE DEFAULT auth.uid(),
  ADD COLUMN IF NOT EXISTS club_id uuid REFERENCES public.clubs(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_teams_user_id ON public.teams(user_id);
CREATE INDEX IF NOT EXISTS idx_teams_club_id ON public.teams(club_id);
CREATE INDEX IF NOT EXISTS idx_match_history_user_id ON public.match_history(user_id);
CREATE INDEX IF NOT EXISTS idx_match_history_club_id ON public.match_history(club_id);
CREATE INDEX IF NOT EXISTS idx_exercises_user_id ON public.exercises(user_id);
CREATE INDEX IF NOT EXISTS idx_exercises_club_id ON public.exercises(club_id);
CREATE INDEX IF NOT EXISTS idx_season_plan_user_id ON public.season_plan(user_id);
CREATE INDEX IF NOT EXISTS idx_season_plan_club_id ON public.season_plan(club_id);

-- -----------------------------------------------------------------------------
-- 3. Columnas de auditoría legal en `public.user_profiles` y trigger actualizado
-- -----------------------------------------------------------------------------
ALTER TABLE IF EXISTS public.user_profiles
  ADD COLUMN IF NOT EXISTS club_authorization_declared boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS minors_consent_declared boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS dpa_version text,
  ADD COLUMN IF NOT EXISTS dpa_accepted_at timestamptz;

CREATE OR REPLACE FUNCTION public.handle_new_auth_user_profile()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  raw_year text := NEW.raw_user_meta_data ->> 'birth_year';
  parsed_year integer := NULL;
BEGIN
  IF raw_year ~ '^\d{4}$' THEN
    parsed_year := raw_year::integer;
    IF parsed_year < 1940 OR parsed_year > 2015 THEN
      parsed_year := NULL;
    END IF;
  END IF;

  INSERT INTO public.user_profiles (
    id,
    email,
    full_name,
    birth_year,
    club_name,
    coach_role,
    main_category,
    province,
    accepted_terms_at,
    terms_version,
    club_authorization_declared,
    minors_consent_declared,
    dpa_version,
    dpa_accepted_at,
    created_at,
    updated_at
  )
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NULLIF(trim(NEW.raw_user_meta_data ->> 'full_name'), ''), ''),
    parsed_year,
    COALESCE(trim(NEW.raw_user_meta_data ->> 'club_name'), ''),
    COALESCE(NULLIF(trim(NEW.raw_user_meta_data ->> 'coach_role'), ''), 'primer_entrenador'),
    COALESCE(NULLIF(trim(NEW.raw_user_meta_data ->> 'main_category'), ''), 'senior_regional'),
    COALESCE(trim(NEW.raw_user_meta_data ->> 'province'), ''),
    CASE
      WHEN (NEW.raw_user_meta_data ->> 'accepted_terms_at') IS NOT NULL
      THEN (NEW.raw_user_meta_data ->> 'accepted_terms_at')::timestamptz
      ELSE NULL
    END,
    NEW.raw_user_meta_data ->> 'terms_version',
    COALESCE((NEW.raw_user_meta_data ->> 'club_authorization_declared')::boolean, false),
    COALESCE((NEW.raw_user_meta_data ->> 'minors_consent_declared')::boolean, false),
    NEW.raw_user_meta_data ->> 'dpa_version',
    CASE
      WHEN (NEW.raw_user_meta_data ->> 'dpa_accepted_at') IS NOT NULL
      THEN (NEW.raw_user_meta_data ->> 'dpa_accepted_at')::timestamptz
      ELSE NULL
    END,
    now(),
    now()
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    full_name = COALESCE(NULLIF(EXCLUDED.full_name, ''), public.user_profiles.full_name),
    birth_year = COALESCE(EXCLUDED.birth_year, public.user_profiles.birth_year),
    club_name = COALESCE(NULLIF(EXCLUDED.club_name, ''), public.user_profiles.club_name),
    coach_role = COALESCE(NULLIF(EXCLUDED.coach_role, ''), public.user_profiles.coach_role),
    main_category = COALESCE(NULLIF(EXCLUDED.main_category, ''), public.user_profiles.main_category),
    province = COALESCE(NULLIF(EXCLUDED.province, ''), public.user_profiles.province),
    club_authorization_declared = public.user_profiles.club_authorization_declared OR EXCLUDED.club_authorization_declared,
    minors_consent_declared = public.user_profiles.minors_consent_declared OR EXCLUDED.minors_consent_declared,
    dpa_version = COALESCE(EXCLUDED.dpa_version, public.user_profiles.dpa_version),
    dpa_accepted_at = COALESCE(EXCLUDED.dpa_accepted_at, public.user_profiles.dpa_accepted_at),
    updated_at = now();

  RETURN NEW;
END;
$$;

-- -----------------------------------------------------------------------------
-- 4. Funciones SECURITY DEFINER estrictas por pertenencia a Club
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_club_member(target_club_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT
    auth.uid() IS NOT NULL
    AND target_club_id IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.club_members cm
      WHERE cm.club_id = target_club_id
        AND cm.user_id = auth.uid()
    );
$$;

CREATE OR REPLACE FUNCTION public.is_club_coordinator(target_club_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT
    auth.uid() IS NOT NULL
    AND target_club_id IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.club_members cm
      WHERE cm.club_id = target_club_id
        AND cm.user_id = auth.uid()
        AND cm.role IN ('owner', 'coordinator')
    );
$$;

REVOKE ALL ON FUNCTION public.is_club_member(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_club_member(uuid) TO authenticated;
REVOKE ALL ON FUNCTION public.is_club_coordinator(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_club_coordinator(uuid) TO authenticated;

-- -----------------------------------------------------------------------------
-- 5. Trigger anti-suplantación y preservación de propietario en UPDATE
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.enforce_row_ownership()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Permitir operaciones administrativas ejecutadas desde SQL Editor / service_role
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.user_id IS NULL THEN
      NEW.user_id := auth.uid();
    ELSIF NEW.user_id <> auth.uid() THEN
      RAISE EXCEPTION 'No autorizado para insertar registros a nombre de otro usuario.'
        USING ERRCODE = '42501';
    END IF;
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    -- Preservar propietario original (o asignar auth.uid() si la fila fuera legacy)
    IF OLD.user_id IS NOT NULL THEN
      NEW.user_id := OLD.user_id;
    ELSE
      NEW.user_id := auth.uid();
    END IF;
    -- Preservar club_id si quien edita no es el propietario directo ni coordinador
    IF OLD.club_id IS NOT NULL AND NEW.club_id IS DISTINCT FROM OLD.club_id THEN
      IF NOT (OLD.user_id = auth.uid() OR public.is_club_coordinator(OLD.club_id)) THEN
        NEW.club_id := OLD.club_id;
      END IF;
    END IF;
    RETURN NEW;
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.enforce_row_ownership() FROM PUBLIC;

-- -----------------------------------------------------------------------------
-- 6. Limpieza de TODAS las políticas previas + Eliminación de `is_founder_staff()`
-- -----------------------------------------------------------------------------
DO $$
DECLARE
  tbl text;
  pol record;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'teams',
    'match_history',
    'exercises',
    'season_plan',
    'app_state',
    'user_profiles',
    'clubs',
    'club_members'
  ]
  LOOP
    IF to_regclass('public.' || tbl) IS NOT NULL THEN
      FOR pol IN
        SELECT policyname
        FROM pg_policies
        WHERE schemaname = 'public' AND tablename = tbl
      LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', pol.policyname, tbl);
      END LOOP;

      EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);
      EXECUTE format('ALTER TABLE public.%I FORCE ROW LEVEL SECURITY;', tbl);
      EXECUTE format('REVOKE ALL ON TABLE public.%I FROM anon, public;', tbl);
      EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.%I TO authenticated;', tbl);
    END IF;
  END LOOP;
END $$;

-- Eliminar definitivamente el bypass global antiguo
DROP FUNCTION IF EXISTS public.is_founder_staff() CASCADE;

-- -----------------------------------------------------------------------------
-- 7. Políticas RLS estrictas por tabla
-- -----------------------------------------------------------------------------

-- 7.1 `user_profiles`: estrictamente personal (`auth.uid() = id`)
CREATE POLICY user_profiles_select_own ON public.user_profiles
  FOR SELECT TO authenticated USING (auth.uid() = id);
CREATE POLICY user_profiles_insert_own ON public.user_profiles
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);
CREATE POLICY user_profiles_update_own ON public.user_profiles
  FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
CREATE POLICY user_profiles_delete_own ON public.user_profiles
  FOR DELETE TO authenticated USING (auth.uid() = id);

-- 7.2 `clubs`: lectura a miembros/creador; creación por usuario autenticado; edición/borrado por coordinador/owner
CREATE POLICY clubs_select_member ON public.clubs
  FOR SELECT TO authenticated USING (created_by = auth.uid() OR public.is_club_member(id));
CREATE POLICY clubs_insert_creator ON public.clubs
  FOR INSERT TO authenticated WITH CHECK (created_by = auth.uid());
CREATE POLICY clubs_update_coordinator ON public.clubs
  FOR UPDATE TO authenticated USING (public.is_club_coordinator(id)) WITH CHECK (public.is_club_coordinator(id));
CREATE POLICY clubs_delete_coordinator ON public.clubs
  FOR DELETE TO authenticated USING (public.is_club_coordinator(id));

-- 7.3 `club_members`: lectura por el propio usuario o miembros del club; gestión por coordinador/owner
CREATE POLICY club_members_select_member ON public.club_members
  FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.is_club_member(club_id));
CREATE POLICY club_members_insert_coordinator ON public.club_members
  FOR INSERT TO authenticated
  WITH CHECK (
    public.is_club_coordinator(club_id)
    OR (
      user_id = auth.uid()
      AND role = 'owner'
      AND EXISTS (SELECT 1 FROM public.clubs c WHERE c.id = club_id AND c.created_by = auth.uid())
    )
  );
CREATE POLICY club_members_update_coordinator ON public.club_members
  FOR UPDATE TO authenticated USING (public.is_club_coordinator(club_id)) WITH CHECK (public.is_club_coordinator(club_id));
CREATE POLICY club_members_delete_coordinator ON public.club_members
  FOR DELETE TO authenticated USING (user_id = auth.uid() OR public.is_club_coordinator(club_id));

-- 7.4 `teams`, `match_history`, `season_plan`:
--     Propietario directo (`user_id = auth.uid()`) O coordinador/owner del mismo `club_id`
DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['teams', 'match_history', 'season_plan']
  LOOP
    IF to_regclass('public.' || tbl) IS NOT NULL THEN
      EXECUTE format('DROP TRIGGER IF EXISTS trg_enforce_ownership_%I ON public.%I;', tbl, tbl);
      EXECUTE format(
        'CREATE TRIGGER trg_enforce_ownership_%I BEFORE INSERT OR UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.enforce_row_ownership();',
        tbl, tbl
      );

      EXECUTE format(
        'CREATE POLICY %I ON public.%I FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL AND (user_id = auth.uid() OR public.is_club_coordinator(club_id)));',
        tbl || '_select_strict', tbl
      );
      EXECUTE format(
        'CREATE POLICY %I ON public.%I FOR INSERT TO authenticated WITH CHECK (auth.uid() IS NOT NULL AND user_id = auth.uid() AND (club_id IS NULL OR public.is_club_member(club_id)));',
        tbl || '_insert_strict', tbl
      );
      EXECUTE format(
        'CREATE POLICY %I ON public.%I FOR UPDATE TO authenticated USING (auth.uid() IS NOT NULL AND (user_id = auth.uid() OR public.is_club_coordinator(club_id))) WITH CHECK (auth.uid() IS NOT NULL AND (club_id IS NULL OR public.is_club_member(club_id)));',
        tbl || '_update_strict', tbl
      );
      EXECUTE format(
        'CREATE POLICY %I ON public.%I FOR DELETE TO authenticated USING (auth.uid() IS NOT NULL AND (user_id = auth.uid() OR public.is_club_coordinator(club_id)));',
        tbl || '_delete_strict', tbl
      );
    END IF;
  END LOOP;
END $$;

-- 7.5 `exercises`: propietario directo O lectura compartida si `visibility = 'club'` dentro del mismo `club_id`
DO $$
BEGIN
  IF to_regclass('public.exercises') IS NOT NULL THEN
    DROP TRIGGER IF EXISTS trg_enforce_ownership_exercises ON public.exercises;
    CREATE TRIGGER trg_enforce_ownership_exercises
      BEFORE INSERT OR UPDATE ON public.exercises
      FOR EACH ROW EXECUTE FUNCTION public.enforce_row_ownership();

    CREATE POLICY exercises_select_strict ON public.exercises
      FOR SELECT TO authenticated
      USING (
        auth.uid() IS NOT NULL
        AND (user_id = auth.uid() OR (visibility = 'club' AND public.is_club_member(club_id)))
      );
    CREATE POLICY exercises_insert_strict ON public.exercises
      FOR INSERT TO authenticated
      WITH CHECK (
        auth.uid() IS NOT NULL
        AND user_id = auth.uid()
        AND (club_id IS NULL OR public.is_club_member(club_id))
      );
    CREATE POLICY exercises_update_strict ON public.exercises
      FOR UPDATE TO authenticated
      USING (auth.uid() IS NOT NULL AND user_id = auth.uid())
      WITH CHECK (
        auth.uid() IS NOT NULL
        AND user_id = auth.uid()
        AND (club_id IS NULL OR public.is_club_member(club_id))
      );
    CREATE POLICY exercises_delete_strict ON public.exercises
      FOR DELETE TO authenticated
      USING (auth.uid() IS NOT NULL AND user_id = auth.uid());
  END IF;
END $$;

-- 7.6 Tabla legacy `app_state` (si existiera): aislamiento estricto por `user_id = auth.uid()`
DO $$
BEGIN
  IF to_regclass('public.app_state') IS NOT NULL THEN
    ALTER TABLE public.app_state
      ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE DEFAULT auth.uid();
    CREATE INDEX IF NOT EXISTS idx_app_state_user_id ON public.app_state(user_id);

    DROP TRIGGER IF EXISTS trg_enforce_ownership_app_state ON public.app_state;
    CREATE TRIGGER trg_enforce_ownership_app_state
      BEFORE INSERT OR UPDATE ON public.app_state
      FOR EACH ROW EXECUTE FUNCTION public.enforce_row_ownership();

    CREATE POLICY app_state_select_own ON public.app_state
      FOR SELECT TO authenticated USING (user_id = auth.uid());
    CREATE POLICY app_state_insert_own ON public.app_state
      FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
    CREATE POLICY app_state_update_own ON public.app_state
      FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
    CREATE POLICY app_state_delete_own ON public.app_state
      FOR DELETE TO authenticated USING (user_id = auth.uid());
  END IF;
END $$;

-- -----------------------------------------------------------------------------
-- 8. Migración segura del Club Fundador (C.D. Álora) sin exposición global
-- -----------------------------------------------------------------------------
-- Solo vincula en `club_members` a los dos correos del club fundador (como
-- 'owner' / 'coordinator') y asigna `club_id` EXCLUSIVAMENTE a las filas de
-- esos usuarios (y filas legacy sin `user_id`), nunca a otros clubes ni cuentas.
DO $$
DECLARE
  founder_club_id uuid;
  uid1 uuid;
  uid2 uuid;
  primary_founder_uid uuid;
BEGIN
  -- REEMPLAZAR con los correos reales registrados en auth.users:
  SELECT id INTO uid1 FROM auth.users WHERE lower(email) = 'reemplazar.fundador1@ammanager.es' LIMIT 1;
  SELECT id INTO uid2 FROM auth.users WHERE lower(email) = 'reemplazar.fundador2@ammanager.es' LIMIT 1;

  primary_founder_uid := COALESCE(uid1, uid2);

  IF primary_founder_uid IS NOT NULL THEN
    INSERT INTO public.clubs (name, slug, created_by)
    VALUES ('C.D. Álora', 'cd-alora', primary_founder_uid)
    ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name
    RETURNING id INTO founder_club_id;

    IF uid1 IS NOT NULL THEN
      INSERT INTO public.club_members (club_id, user_id, role)
      VALUES (founder_club_id, uid1, 'owner')
      ON CONFLICT (club_id, user_id) DO UPDATE SET role = 'owner';
    END IF;

    IF uid2 IS NOT NULL THEN
      INSERT INTO public.club_members (club_id, user_id, role)
      VALUES (founder_club_id, uid2, 'coordinator')
      ON CONFLICT (club_id, user_id) DO UPDATE SET role = 'coordinator';
    END IF;

    -- Backfill exclusivo de filas legacy sin user_id o pertenecientes a los fundadores
    UPDATE public.teams
      SET user_id = COALESCE(user_id, primary_founder_uid),
          club_id = COALESCE(club_id, founder_club_id)
      WHERE user_id IS NULL OR user_id IN (uid1, uid2);

    UPDATE public.match_history
      SET user_id = COALESCE(user_id, primary_founder_uid),
          club_id = COALESCE(club_id, founder_club_id)
      WHERE user_id IS NULL OR user_id IN (uid1, uid2);

    UPDATE public.season_plan
      SET user_id = COALESCE(user_id, primary_founder_uid),
          club_id = COALESCE(club_id, founder_club_id)
      WHERE user_id IS NULL OR user_id IN (uid1, uid2);

    UPDATE public.exercises
      SET user_id = COALESCE(user_id, primary_founder_uid),
          club_id = COALESCE(club_id, founder_club_id)
      WHERE user_id IS NULL OR user_id IN (uid1, uid2);
  END IF;
END $$;

COMMIT;
