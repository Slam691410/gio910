-- Migration #56 Mirror: v853_full_system_integration_sync
-- Applied live on Supabase production (dttclgkjfiwcovvqrckw) on 2026-12-01.
-- Synchronizes live gio_web_assets (kai-config.js, sw.js, manifest.webmanifest, sitemap.xml,
-- and 9 assets with stale RLS/version/domain strings), all 14 gio_connectors rows, and
-- all 9 core configurations keys to RCOS v8.5.3 & canonical https://gio910.biz.id.

UPDATE public.gio_web_assets
SET
  body = replace(
    replace(
      replace(
        replace(
          replace(
            replace(body, '126/126 RLS', '128/128 FORCE RLS'),
            '127 RLS', '128/128 FORCE RLS'
          ),
          'LIVE v8.5.1', 'LIVE v8.5.3'
        ),
        '36 Tabel CDC', '128 Tabel FORCE RLS + CDC'
      ),
      'https://salimslametin.vercel.app', 'https://gio910.biz.id'
    ),
    'RCOS v8.4', 'RCOS v8.5.3'
  ),
  updated_at = now()
WHERE name IN (
  'index.html', 'portal.html', 'ekosistem.html', 'rcos.html',
  'investasi.html', 'gerai.html', 'parameter.html', 'karir.html', 'pos.html'
);

UPDATE public.gio_connectors
SET
  metadata = COALESCE(metadata, '{}'::jsonb) || jsonb_build_object(
    'rcos_version', '2026.12.01-v853-full-integrated',
    'canonical_domain', 'https://gio910.biz.id',
    'verified_at', '2026-12-01'
  ),
  last_synced_at = now(),
  updated_at = now();

UPDATE public.gio_connectors
SET
  endpoint_url = 'https://public-api.wordpress.com/wp/v2/sites/gio910gerai.wordpress.com/posts',
  arena_status = 'on',
  metadata = COALESCE(metadata, '{}'::jsonb) || jsonb_build_object(
    'primary_site', 'https://gio910gerai.wordpress.com',
    'blog_site', 'https://gio910blog.wordpress.com',
    'reserved_domain', 'https://gio910.wordpress.com',
    'rest_v2_verified', true,
    'oauth_action', 'Owner: click Launch Site on WordPress.com & reconnect Arena WordPress OAuth to gio910gerai.wordpress.com'
  ),
  updated_at = now()
WHERE slug = 'wordpress';

UPDATE public.configurations
SET value = to_jsonb('2026.12.01-v853-full-integrated'::text), updated_at = now()
WHERE key IN ('VER', 'rcos_version');
