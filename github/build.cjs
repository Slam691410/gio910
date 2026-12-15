"use strict";

/**
 * GIO910 Zero-Trust Vercel Build Script (github/build.cjs)
 *
 * Prepares dist-vercel/ containing ONLY static assets that are NOT managed in
 * live Supabase `public.gio_web_assets` / serverless lambdas.
 * This prevents stale static files in Git from ever shadowing live Zero-Trust
 * `[[rewrites]]` in github/vercel.toml (e.g. kai-holding-os.js, kai-security-v46.js,
 * kai-access.js, kai-enhancements.js, kai-app.js, rcos.html, investasi.html, etc.).
 */

const fs = require("fs");
const path = require("path");

const ROOT = __dirname;
const OUT = path.join(ROOT, "dist-vercel");

// Assets managed via live Zero-Trust Supabase `gio_web_assets` or serverless lambdas.
// They MUST NOT be copied into dist-vercel/ so Vercel executes [[rewrites]].
const REWRITE_MANAGED_PATHS = new Set([
  "index.html",
  "iklan.html",
  "zoom.html",
  "member-buku.html",
  "info.html",
  "copy-hub.html",
  "ekosistem.html",
  "manifest.webmanifest",
  "sitemap.xml",
  "sw.js",
  "README.md",
  "pages/unduh.html",
  "assets/kai-app.js",
  "assets/kai-enhancements.js",
  "assets/kai-config.js",
  "assets/kai-access.js",
  "assets/kai-security-v46.js",
  "assets/kai-unified-entry.js",
  "assets/kai-enterprise-v49.js",
  "assets/kai-holding-os.js",
  "assets/kai-holding-os.css",
  "assets/kai-realtime.js",
  "assets/kai-connectors-hub.js",
  "assets/kai-live-finance.js",
  "assets/kai-unified-hub.js",
  "assets/kai-unified-hub.css",
  "assets/kai-supabase-bridge.js",
  "assets/kai-copyhub-live.js",
  "assets/kai-page-bridge.js",
  "dao/full/dao-full-console.html",
  "dao/hybrid/dao-hybrid-widget.html",
  "dao/full/dao-web3-adapter.js",
  "seo/widget-ig-freename-kontak.html",
]);

// Directories and non-web extensions excluded from static Vercel output (Zero-Trust).
const EXCLUDED_TOP_DIRS = new Set([
  "api",
  "lib",
  "tests",
  "scripts",
  "vercel-opsi2",
  "dist-vercel",
  "node_modules",
]);

const BLOCKED_STATIC_EXT_RE = /\.(sh|ts|md|cjs|toml|env|secret)$/i;

function shouldCopy(relPath) {
  const norm = relPath.replace(/\\/g, "/");
  if (REWRITE_MANAGED_PATHS.has(norm)) return false;
  if (norm === "package.json" || norm === "package-lock.json" || norm === ".gitignore") return false;
  if (BLOCKED_STATIC_EXT_RE.test(norm)) return false;
  const top = norm.split("/")[0];
  if (EXCLUDED_TOP_DIRS.has(top)) return false;
  if (top.startsWith("dist-opsi")) return false;
  return true;
}

function copyTree(srcDir, relBase = "") {
  let copied = 0;
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const rel = relBase ? `${relBase}/${entry.name}` : entry.name;
    const srcPath = path.join(srcDir, entry.name);
    if (entry.isDirectory()) {
      const top = rel.split("/")[0];
      if (EXCLUDED_TOP_DIRS.has(top) || top.startsWith("dist-opsi") || entry.name.startsWith(".")) {
        continue;
      }
      copied += copyTree(srcPath, rel);
    } else if (entry.isFile()) {
      if (!shouldCopy(rel)) continue;
      const destPath = path.join(OUT, rel);
      fs.mkdirSync(path.dirname(destPath), { recursive: true });
      fs.copyFileSync(srcPath, destPath);
      copied += 1;
    }
  }
  return copied;
}

function build() {
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });
  const count = copyTree(ROOT);
  return { outDir: OUT, filesCopied: count };
}

if (require.main === module) {
  const res = build();
  console.log(`[gio910-build] Zero-Trust dist-vercel ready (${res.filesCopied} static files, rewrite-managed assets delegated to Supabase gio_web_assets).`);
}

module.exports = { build, shouldCopy, REWRITE_MANAGED_PATHS };
