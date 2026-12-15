# GIO910 repository

This is the Git source tree for the GIO910 web portal and its supporting code. It is a source snapshot, **not proof that production services, data, credentials, backups, or external integrations are current or healthy**. Runtime status must be verified in the relevant provider console.

## Layout

- `github/` — Vercel-facing site, API handlers, browser assets, embedded Copy Hub source map, tests, and multi-target build scripts.
- `supabase/` — database schema, migrations, Edge Functions, and setup notes. Applying migrations or deploying functions is a separate production operation.
- `appscript/`, `dao/`, `seo/`, `cloudflare-opsi2/` — retained Apps Script, DAO, SEO, and DNS materials; verify their status before reuse.
- `PEMBENAHAN-REPO-2026-12-15.md` — this change's repository-scoped audit checklist and remaining external dependencies.

## Local verification

Requires Node.js 20+ and Bash. No npm dependencies are needed for the current checks.

```sh
cd github
npm test
npm run build
npm run build:all
```

`ci/verify-builds.yml` is a ready-to-install GitHub Actions workflow template. It is not active yet: GitHub rejected adding `.github/workflows/verify-builds.yml` from this session because the connected GitHub App lacks the `workflows` permission. Until an owner enables that permission and installs the file at the standard workflow path, run the checks locally. The template verifies Copy Hub bundle parity, scans text and embedded gzip bundles for common leaked-key formats, then tests and builds.

When editing files included in the Copy Hub download map, refresh the embedded map before committing:

```sh
cd github
node scripts/sync-copyhub-bundle.cjs --write
node scripts/sync-copyhub-bundle.cjs --check
```

## Change and deployment policy

- Work on the supplied branch and use a pull request into `main`; do not force-push or bypass review.
- Do not put API keys, OAuth tokens, private keys, personal records, or production exports in Git. Browser Firebase keys are still public values and must be restricted to intended origins/APIs; use server-side secrets for privileged operations.
- Production deploys, database migrations, DNS changes, external account changes, and secret rotation are separate operations. Run the local checks and review the exact change before triggering them.
- The checked-in Vercel root directory is the `github/` folder. Confirm the Vercel project setting and deployment status in Vercel before assuming a Git push publishes anything.
- Use `github/README.md` for the current project map and `PEMBENAHAN-REPO-2026-12-15.md` for verified work and blockers. Older handoff documents are retained only where clearly labelled historical.
