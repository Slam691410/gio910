# Arsip tujuan penyimpanan — GIO910

> **Status: HISTORIS, bukan panduan deploy terkini.** Dokumen awal ini mengasumsikan unggah manual sejumlah folder, penggunaan Google Apps Script sebagai backend, dan opsi publikasi yang belum diverifikasi. Jangan ikuti perintah deployment di versi terdahulu tanpa peninjauan keamanan dan konfirmasi pemilik layanan.

Repository kanonik saat ini adalah `Slam691410/gio910`. Tata letak dan cara verifikasinya dijelaskan di [README.md](README.md); checklist pembenahan yang terverifikasi ada di [PEMBENAHAN-REPO-2026-12-15.md](PEMBENAHAN-REPO-2026-12-15.md).

Folder `appscript/`, `dao/`, `seo/`, dan `cloudflare-opsi2/` tetap disimpan untuk referensi dan distribusi yang mungkin masih dipakai. Keberadaan kode di Git bukan bukti bahwa deployment atau integrasi tersebut aktif.

Jangan publikasikan aplikasi internal dengan akses anonim luas (`Anyone`) atau mengisi secret langsung di browser. Sebelum memakai ulang arsip, audit autentikasi, izin data, domain/origin, key, backup, dan proses pemulihannya terlebih dahulu.
