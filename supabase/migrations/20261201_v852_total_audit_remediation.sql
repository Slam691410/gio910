-- =============================================================================
-- GIO910 v8.5.2 Total Audit & Remediation Migration (2026-12-01)
-- Applied live to Supabase production project dttclgkjfiwcovvqrckw
-- =============================================================================

-- 1. Create missing table public.trading_sim_runs with full RLS (fixes 500 in gio910-hub)
CREATE TABLE IF NOT EXISTS public.trading_sim_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  candidate_code text,
  asset_symbol text NOT NULL DEFAULT 'BBCA',
  final_equity_idr numeric(18,2) NOT NULL DEFAULT 100000000,
  return_pct numeric(8,4) NOT NULL DEFAULT 0,
  max_drawdown_pct numeric(8,4) NOT NULL DEFAULT 0,
  score numeric(6,2) NOT NULL DEFAULT 0 CHECK (score >= 0 AND score <= 100),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_trading_sim_runs_candidate_code ON public.trading_sim_runs (candidate_code);
CREATE INDEX IF NOT EXISTS idx_trading_sim_runs_created_at ON public.trading_sim_runs (created_at DESC);

ALTER TABLE public.trading_sim_runs ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.trading_sim_runs FROM anon;
REVOKE INSERT, UPDATE, DELETE ON public.trading_sim_runs FROM authenticated;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'trading_sim_runs' AND policyname = 'trading_sim_runs_service_all'
  ) THEN
    CREATE POLICY trading_sim_runs_service_all ON public.trading_sim_runs
      FOR ALL TO service_role USING (true) WITH CHECK (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'trading_sim_runs' AND policyname = 'trading_sim_runs_admin_read'
  ) THEN
    CREATE POLICY trading_sim_runs_admin_read ON public.trading_sim_runs
      FOR SELECT TO authenticated USING (public.is_admin() OR public.is_auditor());
  END IF;
END $$;

-- 2. Sync configuration key aliases expected by gio910-hub (/params & /governance)
INSERT INTO public.configurations (key, value, description, updated_at)
SELECT 'CORPORATE_GOVERNANCE_STRUCTURE', value,
  'Alias tersinkron dari CORPORATE_OWNERSHIP_GOVERNANCE_POLICY untuk gio910-hub /governance & /params (v8.5.2)', now()
FROM public.configurations WHERE key = 'CORPORATE_OWNERSHIP_GOVERNANCE_POLICY'
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, description = EXCLUDED.description, updated_at = now();

INSERT INTO public.configurations (key, value, description, updated_at)
SELECT 'FUNDING_CHANNEL_POLICY', value,
  'Alias tersinkron dari OPEN_FUNDING_STRATEGY_POLICY untuk gio910-hub /governance & /params (v8.5.2)', now()
FROM public.configurations WHERE key = 'OPEN_FUNDING_STRATEGY_POLICY'
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, description = EXCLUDED.description, updated_at = now();

INSERT INTO public.configurations (key, value, description, updated_at)
SELECT 'RECRUITMENT_POLICY', value,
  'Alias tersinkron dari RECRUITMENT_QUOTA_POLICY untuk gio910-hub /governance & /params (v8.5.2)', now()
FROM public.configurations WHERE key = 'RECRUITMENT_QUOTA_POLICY'
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, description = EXCLUDED.description, updated_at = now();

INSERT INTO public.configurations (key, value, description, updated_at)
SELECT 'AFFILIATE_POLICY', value,
  'Alias tersinkron dari AFFILIATE_COMMISSIONS_POLICY untuk gio910-hub /governance & /params (v8.5.2)', now()
FROM public.configurations WHERE key = 'AFFILIATE_COMMISSIONS_POLICY'
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, description = EXCLUDED.description, updated_at = now();

INSERT INTO public.configurations (key, value, description, updated_at)
VALUES (
  'TRADING_SIM_POLICY',
  jsonb_build_object(
    'version', '8.5.2',
    'starting_capital_idr', 100000000,
    'min_trades', 3,
    'max_drawdown_pct', 10,
    'pass_score', 70,
    'investment_divisions_required', true,
    'target_table', 'trading_sim_runs'
  ),
  'Kebijakan Trading Simulator Karir untuk gio910-hub /params & /career (v8.5.2)',
  now()
)
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, description = EXCLUDED.description, updated_at = now();

-- 3. Update stale configurations to verified 2026-12-01 production state
UPDATE public.configurations
SET value = jsonb_build_object(
      'domain', 'gio910.biz.id',
      'status', 'verified_live',
      'misconfigured', false,
      'configured_by', 'A',
      'current_a', jsonb_build_array('64.29.17.65', '216.198.79.65'),
      'nameservers', jsonb_build_array('ns1.vercel-dns.com', 'ns2.vercel-dns.com'),
      'service_type', 'zeit.world',
      'verified_at', '2026-12-01T17:15:00+07:00'
    ),
    updated_at = now()
WHERE key = 'custom_domain_dns_target';

UPDATE public.configurations
SET value = jsonb_build_object(
      'accounts', 259,
      'target_fte_model', 259,
      'pemilik', 2,
      'manajemen', 20,
      'staf', 223,
      'freelancer', 12,
      'auditor', 1,
      'tamu', 1,
      'real_verified_emails', 1,
      'synthetic_seed_emails', 258,
      'synced_at', '2026-12-01T17:15:00+07:00'
    ),
    updated_at = now()
WHERE key = 'SDM_MODEL';

UPDATE public.configurations SET value = '"rcos-v8.5.2-total-remediation"'::jsonb, updated_at = now() WHERE key = 'rcos_version';
UPDATE public.configurations SET value = '"2026.12.01-v852-total-remediation"'::jsonb, updated_at = now() WHERE key = 'VER';

UPDATE public.company_golive_checklist
SET status = 'completed',
    evidence_note = 'Terverifikasi LIVE 2026-12-01 via Vercel get_domain_config: misconfigured=false, NS ns1/ns2.vercel-dns.com, A 64.29.17.65 & 216.198.79.65.',
    updated_at = now()
WHERE code = 'GL-21';
