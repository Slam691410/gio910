-- =============================================================================
-- GIO910 v8.5.2b Deep Security Hardening & Registry Sync (2026-12-01)
-- Applied live to Supabase production project dttclgkjfiwcovvqrckw (Migration #55)
-- =============================================================================

-- 1. FORCE ROW LEVEL SECURITY on all base tables in public schema (service_role retains BYPASSRLS)
DO $$
DECLARE
  tbl record;
BEGIN
  FOR tbl IN
    SELECT c.relname
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relkind = 'r' AND c.relforcerowsecurity = false
  LOOP
    EXECUTE format('ALTER TABLE public.%I FORCE ROW LEVEL SECURITY;', tbl.relname);
  END LOOP;
END $$;

-- 2. Tighten public.configurations RLS policies from public -> authenticated
DROP POLICY IF EXISTS "Pemilik and Manajemen can view all configurations" ON public.configurations;
CREATE POLICY "Pemilik and Manajemen can view all configurations"
  ON public.configurations FOR SELECT TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "Pemilik can update all configurations" ON public.configurations;
CREATE POLICY "Pemilik can update all configurations"
  ON public.configurations FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 3. Quarantine placeholder DAO proposals clearly as sandbox_only in metadata
UPDATE public.dao_proposals
SET metadata = COALESCE(metadata, '{}'::jsonb) || jsonb_build_object(
      'sandbox_only', true,
      'production_execution_blocked', true,
      'remediated_at', '2026-12-01T17:45:00+07:00',
      'note', 'Menunggu keputusan M3-04 & alamat Safe Multi-Sig 0x valid sebelum aktivasi on-chain'
    ),
    updated_at = now()
WHERE address_status = 'invalid_placeholder';
