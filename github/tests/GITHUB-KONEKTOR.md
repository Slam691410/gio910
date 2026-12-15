# Konektor GitHub GIO910 (RCOS v8.5.2 Full-Access Ready)

Endpoint `/api/github` mendukung dua mode operasi yang aman secara otomatis:

1. **Mode Full-Access Terautentikasi (`authenticated-full-access`)** — aktif saat `GITHUB_TOKEN` (Fine-Grained PAT server-side) dipasang di Vercel Environment Variables:
   - `GET /api/github` & `GET /api/github?detail=1`: membaca metadata repository, commit terakhir, pull request terbuka, dan status GitHub Actions.
   - `POST /api/github`: mengeksekusi aksi tulis (`create_issue`, `dispatch_workflow`, `create_comment`) yang diproteksi ketat oleh header `X-Master-Key` (`GIO910_MASTER_KEY` / `RCOS_CRON_SECRET`) atau sesi aktif `Pemilik`/`Manajemen` terverifikasi lewat `gio910-auth/me`.
2. **Mode Fallback Publik (`public-read-only`)** — aktif otomatis jika `GITHUB_TOKEN` belum dipasang:
   - `GET /api/github` tetap membaca status publik repository `Slam691410/gio910` tanpa kredensial, sementara `POST` ditolak dengan HTTP `405`.

**Aturan Keamanan:** Jangan pernah menaruh `GITHUB_TOKEN` atau API key di kode browser/repository. Jalankan pengujian lokal dengan:
```bash
node --test github/tests/github-connector.test.cjs
node github/tests/kyc-toolbar.test.cjs
```
