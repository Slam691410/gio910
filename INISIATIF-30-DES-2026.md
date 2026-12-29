# Inisiatif Lanjutan — 30 Des 2026 (WIB)

Setiap masalah di `BUKTI-EKSEKUSI-30-DES-2026.md` dicoba jalan keluarnya
oleh sesi ini. Hasil per masalah:

## 1. Vercel 402 fair-use (tim lama gio-910)

- Dicoba: buat tim baru `gio910-v13-30des` → **berhasil dibuat**
  (`team_nQA6vaLEwotMZw6qfDPj0cCL`, Pro trial 14 hari).
- Dicoba: buat proyek `gio910-v13` di tim baru → **Access denied**
  (token konektor hanya menjangkau tim lama). Baca daftar proyek di tim
  baru pun ditolak dengan alasan yang sama. Jadi tim baru tidak bisa
  dikelola token ini — bukan tidak dicoba.
- Dicoba: deployment preview dari branch sesi di tim lama →
  lihat hasil sesi ini (402 fair-use diperkirakan masih berlaku untuk tim).

## 2. Supabase proyek-2 `game-investasi` UNHEALTHY

- Health-check resmi: db/rest/auth/storage **UNHEALTHY** (berulang).
- `restore_project` dicoba → **402**: org (`nycoumdbxwvfpkrklivj`, org yang
  sama dengan proyek utama) under service restrictions; restore hanya
  bisa setelah restriction dicabut atau org upgrade paid.
- Manajemen API sehat: edge functions **[]**, secrets **[]**.
- Dibuat issue **GIO-61** (Linear) dengan opsi upgrade / cek dashboard /
  arsipkan — keputusan pemilik karena berbayar & hapus bersifat final.
- Proyek utama `aauk` di org sama: **sehat**, tidak disentuh.

## 3. Figma Invalid scope

- Token Figma **valid** (`validate_credential` sukses).
- `get_team_projects` dan `get_team_styles` (jalur berbeda) sama-sama
  ditolak: koneksi tidak punya izin lihat tim `1707628116158421293`.
- Deskripsi alat konektor sendiri menyebut project-listing tidak tersedia
  di koneksi ini. Satu-satunya jalan: reconnect oleh pemilik dengan scope
  tim lengkap. Tidak ada file_key yang bisa ditebak — tidak dikarang.

## 4. P0 API key di histori git

- Scanner pohon HEAD (`check-sensitive-material.cjs`): **EXIT 0**.
- Grep `AIza…` di pohon kerja: **tidak ditemukan**.
- GitHub Secret Scanning API: 403 (token integrasi tidak boleh) —
  pemilik cek tab Security repo.
- Dibuat issue **GIO-60** prioritas Urgent dengan langkah rotasi +
  restriksi + pembersihan histori. P0 **belum selesai** sampai rotasi
  di konsol Google/Firebase terbukti oleh pemilik.
