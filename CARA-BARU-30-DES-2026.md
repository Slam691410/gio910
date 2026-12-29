# Cara Baru yang Dicoba & Terbukti — 30 Des 2026 (WIB)

Kritik pemilik: "dikira hanya ada cara-cara anda yang gagal".
Dokumen ini mencatat cara yang **berbeda** dari jalur yang gagal,
beserta hasil aktualnya.

## Figma — CARA BARU BERHASIL (jalur per-file)

- Jalur tim (`get_team_projects`, `get_team_styles`) ditolak scope.
- Cara baru: file_key digali dari repo (`figma.com/file/oiSuDVXhzfUzi0nSO7FFyB`),
  lalu alat **per-file**: `get_file_meta`, `get_comments`, `get_file`,
  `post_comment`.
- Hasil: file "KIK's team library" terbaca (role owner), 6 komentar lama
  terbaca, token Fuschia/Iris (91:0–91:5) terbaca dari pohon file,
  **komentar baru terposting** (ID 2060906883, 30 Des 01:57 WIB).
- Komentar lama di file itu sendiri menjelaskan: koneksi punya scope
  file/styles/comments, belum `projects:read` — listing tim memang
  mustahil dari koneksi ini, per-file tidak butuh.
- **Status: SELESAI untuk kebutuhan file ini.** Reconnect hanya perlu
  bila butuh listing semua folder tim.

## Hosting situs — CARA BARU dicoba dua jalur

### a) Supabase Edge Function `gio910-site` (proyek utama)

- Dibuat & **ACTIVE** (v1, verify_jwt=false): menyajikan aset dari
  `gio_web_assets` berdasarkan `?name=`.
- Uji dari dalam DB via pg_net (request 26311): **402 — service
  restricted: exceed_cached_egress_quota, exceed_egress_quota**.
- Artinya akar seluruh restriction org ketemu: **kuota egress habis**.
  Fungsi sudah terpasang; begitu kuota reset/upgrade, situs langsung
  tersaji dari fungsi ini tanpa pekerjaan tambahan.
- URL: `https://aaukdcbmlfuavavoyawj.supabase.co/functions/v1/gio910-site?name=index.html`

### b) GitHub Pages (sumber branch main, root)

- File pengalih `index.html` di root repo + arsip bukti **merged ke main**
  via PR #14 (merge `cb22e569`, 30 Des 01:58 WIB).
- Enable Pages via API: **403 Resource not accessible by integration**
  (token sesi tanpa scope pages-admin).
- **Tinggal satu toggle pemilik (gratis, ±1 menit):**
  Settings → Pages → Source: Deploy from a branch → Branch: `main` / `/ (root)`.
- Catatan jujur: `github/index.html` memakai 33 referensi absolut
  (`/assets/…`) yang di subpath Pages akan patah sebagian; Edge Function
  jalur (a) adalah jalur utama begitu egress pulih.

## Supabase proyek-2 — CARA BARU: gali metadata, bukan query DB

- `get_auth_config`: `site_url = kantor-ai-lyart.vercel.app` → proyek ini
  backend auth `kantor-ai`. **Opsi hapus DICABUT** (addendum GIO-61).
- Signup email aktif di proyek restricted.
- Hanya ada **satu organisasi** — tidak ada org alternatif.
- `list_api_keys` mengembalikan kunci legacy secara lengkap →
  **rotasi kunci wajib** (kunci tidak disalin ke dokumen mana pun).
- Akar restriction = egress quota org (sama dengan temuan Edge Function).

## Vercel tim baru — cara ketiga ikut ditolak

- Deploy langsung ke tim baru `gio910-v13-30des` tanpa proyek:
  **Access denied scope token** (percobaan ke-3 dengan cara berbeda).
- Vercel jalur ini resmi ditutup dari sesi ini; hosting dialihkan ke
  dua jalur di atas.

## P0 API key — status tetap GIO-60

Scanner HEAD bersih (exit 0), GitHub secret-scanning API 403 untuk token
integrasi, rotasi di konsol Google tetap langkah pemilik.
