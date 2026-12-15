# GIO910 — checklist pembenahan repositori

Tanggal pemeriksaan: 15 Desember 2026 (UTC). Cakupan: checkout Git saat ini dan file yang dapat diverifikasi lokal. Ini **bukan** audit live penuh atas Vercel, Supabase, Google Cloud, DNS, atau data pihak ketiga.

## Tuntas di perubahan ini

- [x] Sinkronkan 46 berkas yang tertanam di peta unduhan Copy Hub dengan sumber terpilih di `github/`; hapus entri sumber lama yang tidak lagi ada. Tambahkan generator dan pemeriksaan `--check` agar perubahan berikutnya tidak membiarkan salinan kedua basi.
- [x] Hapus konfigurasi Firebase berisi Google API key dari salinan JavaScript lawas dalam bundle Copy Hub. Kode terpilih yang tersimpan sekarang dan bundle hasil regenerasi tidak lagi berisi literal API key tersebut.
- [x] Tambahkan tes regresi sinkronisasi bundle dan pemindai pola umum key/token untuk teks biasa maupun gzip bundle.
- [x] Siapkan definisi workflow GitHub Actions di `ci/verify-builds.yml`; definisi mencakup pemeriksaan bundle, tes, build Vercel, dan seluruh target distribusi. Aktivasi di lokasi standar terhalang permission GitHub (lihat sisa tindakan).
- [x] Ganti README root yang kosong dengan panduan sumber, tes, workflow, dan batas deployment yang tidak mengasumsikan status produksi.
- [x] Jalankan seluruh verifikasi lokal (rincian di bawah).

## Tindakan yang belum dapat dinyatakan selesai

- [~] **Rotasi dan pembatasan Firebase/Google API key — P0.** Key client lama ditemukan pada snapshot sumber yang akan dihapus dari bundle. Key browser Firebase memang bukan rahasia server, tetapi harus dianggap terekspos: cabut/ganti di Google Cloud Console, batasi API yang diperbolehkan dan HTTP referrer yang sah, lalu verifikasi Firebase Auth domain serta aturan produk. Tidak ada kredensial Cloud Console pada checkout ini; saya tidak mengubah pengaturan eksternal maupun mengklaim key telah dicabut. Hindari mengembalikan key ke Git.
- [~] **Status deploy Vercel.** Repo memuat `github/vercel.toml` dan workflow build lokal, tetapi konfigurasi Root Directory, auto-deploy, serta deployment produksi harus dikonfirmasi pada proyek Vercel. Perubahan ini tidak mengubah deployment produksi.
- [~] **Sinkronisasi Supabase / sumber produksi.** Migration, Edge Functions, metrik hidup, Realtime, rahasia, dan backup belum diterapkan atau diuji terhadap proyek aktif dalam pekerjaan repo ini. Jangan menyimpulkan aman/siap hanya dari file Git.
- [ ] **Pasang workflow aktif di GitHub.** Push `.github/workflows/verify-builds.yml` ditolak GitHub: GitHub App sesi ini tidak memiliki permission `workflows`. Workflow masih berupa template `ci/verify-builds.yml`; diperlukan jalur berizin dari pemilik repo, baru kemudian hasil job PR dapat diperiksa.
- [ ] **Riwayat Git publik.** Menghapus literal dari file terbaru tidak menghapus salinan di commit historis. Karena repository publik, lakukan rotasi terlebih dahulu. Jangan rewrite history secara otomatis karena dapat merusak kolaborasi, referensi commit, dan deployment.

## Verifikasi lokal (15 Desember 2026)

Dijalankan dari `github/` dengan Node.js 20+ setelah perubahan akhir:

- `npm test` — **lulus**: pemindai rahasia, 15 tes Node (termasuk gateway dan paritas bundle), serta 8 assertion KYC toolbar.
- `npm run build` — **lulus**; 133 berkas statis disiapkan.
- `npm run build:all` — **lulus** untuk 5 target distribusi.
- `node scripts/sync-copyhub-bundle.cjs --check` — **lulus**; 46 berkas tertanam cocok dengan sumber.
- `git diff --check` — **lulus**.

Build menghasilkan direktori `dist-*` yang diabaikan Git. Semua klaim status di atas hanya untuk kode lokal pada branch kerja sampai PR diterima.
