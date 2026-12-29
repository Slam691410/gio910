# Panduan Deploy — Supabase + Vercel (statis)

Situs di folder ini murni statis (HTML/CSS/JS/JSON) dan dapat disajikan host statis mana pun tanpa build. Panduan ini untuk jalur Supabase + Vercel bila diinginkan; halaman situs tidak bergantung padanya (snapshot statis: `gateway.json`, `rantai-snapshot.json`).

## 1. Basis data (Supabase)
- Impor `schema.sql` (folder ini) melalui Supabase Dashboard → SQL Editor pada proyek tujuan.
- Konfigurasi aplikasi ada di tabel `configurations` (key/value JSONB).

## 2. Edge Function API
- Kode fungsi: `gio910-api.ts` (folder ini — salinan statis dari `supabase/functions/gio910-api/` di repo).
- Deploy: `supabase functions deploy gio910-api`.

## 3. Shared environment variables (Vercel, level tim)
- `KAI_APP_VERSION`
- `KAI_SUPABASE_URL`
- `KAI_SUPABASE_ANON_KEY`
- `KAI_SUPABASE_API_URL`
- `KAI_SUPABASE_AUTH_URL`
- `KAI_SUPABASE_HUB_URL`
- `KAI_SUPABASE_INVEST_URL`
- `KAI_SUPABASE_OPS_URL`

## 4. Hosting situs (Vercel)
- Root directory proyek: folder situs ini (`github/`).
- Build/install/output: kosongkan (framework None) — tidak ada build step.
- Domain kustom: arahkan DNS (A/CNAME) ke Vercel lalu tambahkan domain pada proyek.

## Catatan kemandirian
Halaman unduh di situs ini menaut langsung ke berkas statis (`_stack/schema.sql`, `_stack/gio910-api.ts`, `vercel.toml`, kontrak `.sol`, `dao/PANDUAN_HYBRID_DAN_FULL_DAO.md`), bukan ke endpoint `/api/*`, sehingga tetap berfungsi di host statis non-Vercel.
