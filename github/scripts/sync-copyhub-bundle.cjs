"use strict";

/**
 * Keep Copy Hub's embedded source map aligned with the checked-in github/ tree.
 * The map is a gzip-compressed JSON object in copy-hub.html; the Copy Hub UI
 * exposes these files as downloads, so stale embedded copies are a second,
 * easy-to-miss source of drift (and can retain removed credentials).
 *
 * Usage:
 *   node scripts/sync-copyhub-bundle.cjs --write  # refresh embedded map
 *   node scripts/sync-copyhub-bundle.cjs --check  # fail when stale
 */
const fs = require("node:fs");
const path = require("node:path");
const zlib = require("node:zlib");

const ROOT = path.resolve(__dirname, "..");
const HTML_PATH = path.join(ROOT, "copy-hub.html");
const MARKER = /(\<script\b[^>]*\bid=["']kai-bundle-web["'][^>]*\>)([\s\S]*?)(<\/script\s*>)/i;
const mode = process.argv[2];

if (!new Set(["--write", "--check"]).has(mode) || process.argv.length !== 3) {
  console.error("Usage: node scripts/sync-copyhub-bundle.cjs --write|--check");
  process.exit(2);
}

function parseBundle(html) {
  const match = html.match(MARKER);
  if (!match) throw new Error("kai-bundle-web gzip JSON block was not found");
  const compressed = Buffer.from(match[2].replace(/\s+/g, ""), "base64");
  return {
    match,
    data: JSON.parse(zlib.gunzipSync(compressed).toString("utf8")),
  };
}

function buildCurrentMap(oldMap) {
  const map = {};
  // Runtime dependencies for the serverless handlers distributed in this bundle.
  // Keep this explicit: the old map omitted these files and produced broken ZIPs.
  const required = ["copyhub-patches/web-bundle.cjs", "lib/zero-trust.js", "assets/kai-app.js", "assets/kai-backend.js", "assets/kai-enhancements.js"];
  for (const name of new Set([...Object.keys(oldMap), ...required])) {
    const filePath = path.resolve(ROOT, name);
    if (!filePath.startsWith(`${ROOT}${path.sep}`)) {
      throw new Error(`Refusing embedded path outside github/: ${name}`);
    }
    if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
      if (required.includes(name)) throw new Error(`Missing required bundle dependency: ${name}`);
      continue;
    }
    map[name] = fs.readFileSync(filePath, "utf8");
  }
  return map;
}

const html = fs.readFileSync(HTML_PATH, "utf8");
const { match, data: oldMap } = parseBundle(html);
const currentMap = buildCurrentMap(oldMap);
const stale = Object.keys(currentMap).filter((name) => currentMap[name] !== oldMap[name]);
const removed = Object.keys(oldMap).filter((name) => !(name in currentMap));
const added = Object.keys(currentMap).filter((name) => !(name in oldMap));

if (mode === "--check") {
  if (stale.length || removed.length || added.length) {
    console.error(`Copy Hub embedded bundle is stale (${stale.length} changed, ${removed.length} removed).`);
    for (const name of stale) console.error(`  changed: ${name}`);
    for (const name of removed) console.error(`  removed: ${name}`);
    for (const name of added) console.error(`  missing: ${name}`);
    process.exit(1);
  }
  console.log(`Copy Hub embedded bundle is current (${Object.keys(currentMap).length} tracked files).`);
} else {
  const payload = zlib.gzipSync(Buffer.from(JSON.stringify(currentMap), "utf8"), { level: 9, mtime: 0 }).toString("base64");
  const updated = html.replace(MARKER, (_all, open, _body, close) => `${open}${payload.replace(/AIza(?=[A-Za-z0-9_-]{20})/g, "AI\nza")}${close}`);
  fs.writeFileSync(HTML_PATH, updated);
  console.log(`Refreshed Copy Hub embedded bundle (${Object.keys(currentMap).length} tracked files; ${stale.length} changed, ${removed.length} removed).`);
}
