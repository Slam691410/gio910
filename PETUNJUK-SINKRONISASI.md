# Petunjuk sinkronisasi GIO910 saat ini

Dokumen ini menggantikan petunjuk unggah ZIP dan baseline lama. Repository aktif: `Slam691410/gio910`; branch kerja ditentukan oleh Arena. Jangan membuat branch alternatif atau push langsung ke `main`.

## Prosedur perubahan

1. Kerjakan hanya pada branch aktif yang disediakan Arena.
2. Periksa `git status` dan tinjau diff sebelum perubahan.
3. Untuk perubahan di `github/`, jalankan:
   ```sh
   cd github
   npm test
   npm run build
   npm run build:all
   ```
4. Jika mengubah salah satu file yang tertanam di `github/copy-hub.html`, perbarui snapshot dan uji paritas:
   ```sh
   node scripts/sync-copyhub-bundle.cjs --write
   node scripts/sync-copyhub-bundle.cjs --check
   ```
5. Buat pull request dari branch kerja ke `main` dan jalankan pemeriksaan lokal. Template `ci/verify-builds.yml` belum aktif karena GitHub menolak penulisan `.github/workflows/` dari sesi ini (konektor tidak memiliki izin `workflows`); pemilik repository perlu memasangnya melalui jalur berizin.
6. Deploy produksi, migrasi Supabase, rotasi secret, OAuth, dan DNS adalah langkah terpisah. Jangan menganggap semuanya terjadi otomatis setelah merge.

## Batas & keamanan

- File ini adalah panduan sumber-kode, bukan runbook pemulihan atau bukti kesehatan layanan.
- Jangan upload berkas `.env`, token, key, dump produksi, data identitas, atau arsip pelanggan.
- Google/Firebase API key yang pernah masuk ke repository harus dianggap terekspos meskipun dibersihkan dari versi terbaru. Rotasi dan pembatasan dilakukan melalui konsol Google Cloud; pemindaian Git saat ini tidak menghapus riwayat commit.
- Verifikasi konfigurasi Vercel (termasuk Root Directory `github`), Supabase, domain, backup, dan akun OAuth langsung pada penyedia sebelum operasi produksi.
