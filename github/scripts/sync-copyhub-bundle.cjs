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
const PAYLOAD_PATH = path.join(ROOT, "lib/copyhub-web-payload.json");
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
  for (const name of Object.keys(oldMap)) {
    const filePath = path.resolve(ROOT, name);
    if (!filePath.startsWith(`${ROOT}${path.sep}`)) {
      throw new Error(`Refusing embedded path outside github/: ${name}`);
    }
    if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) continue;
    map[name] = fs.readFileSync(filePath, "utf8");
  }
  return map;
}

const html = fs.readFileSync(HTML_PATH, "utf8");
const { match, data: oldMap } = parseBundle(html);
const currentMap = buildCurrentMap(oldMap);
const stale = Object.keys(currentMap).filter((name) => currentMap[name] !== oldMap[name]);
const removed = Object.keys(oldMap).filter((name) => !(name in currentMap));

if (mode === "--check") {
  if (stale.length || removed.length) {
    console.error(`Copy Hub embedded bundle is stale (${stale.length} changed, ${removed.length} removed).`);
    for (const name of stale) console.error(`  changed: ${name}`);
    for (const name of removed) console.error(`  removed: ${name}`);
    process.exit(1);
  }
  if (!fs.existsSync(PAYLOAD_PATH) || JSON.parse(fs.readFileSync(PAYLOAD_PATH, "utf8")) !== match[2].replace(/\s+/g, "")) {
    throw new Error("Public Copy Hub payload does not match the checked-in bundle; run --write.");
  }
  console.log(`Copy Hub embedded bundle is current (${Object.keys(currentMap).length} tracked files).`);
} else {
  const payload = zlib.gzipSync(Buffer.from(JSON.stringify(currentMap), "utf8"), { level: 9, mtime: 0 }).toString("base64");
  const updated = html.replace(MARKER, (_all, open, _body, close) => `${open}${payload}${close}`);
  fs.writeFileSync(HTML_PATH, updated);
  fs.writeFileSync(PAYLOAD_PATH, JSON.stringify(payload) + "\n");
  console.log(`Refreshed Copy Hub embedded bundle (${Object.keys(currentMap).length} tracked files; ${stale.length} changed, ${removed.length} removed).`);
}
