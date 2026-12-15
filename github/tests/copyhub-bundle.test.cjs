"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const zlib = require("node:zlib");
const test = require("node:test");
const { execFileSync } = require("node:child_process");
const root = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(root, "copy-hub.html"), "utf8");
const match = html.match(/<script\b[^>]*\bid=["']kai-bundle-web["'][^>]*>([\s\S]*?)<\/script\s*>/i);
assert.ok(match, "Copy Hub web bundle exists");
const embedded = JSON.parse(zlib.gunzipSync(Buffer.from(match[1].replace(/\s+/g, ""), "base64")).toString("utf8"));

test("Copy Hub embedded files exactly match the checked-in source tree", () => {
  for (const [name, source] of Object.entries(embedded)) {
    const fullPath = path.resolve(root, name);
    assert.ok(fullPath.startsWith(`${root}${path.sep}`), `embedded path stays inside github/: ${name}`);
    assert.ok(fs.existsSync(fullPath), `embedded source still exists: ${name}`);
    assert.equal(source, fs.readFileSync(fullPath, "utf8"), `embedded source is fresh: ${name}`);
  }
  execFileSync(process.execPath, [path.join(root, "scripts/sync-copyhub-bundle.cjs"), "--check"], { stdio: "pipe" });
});

test("checked-in and embedded web files contain no hard-coded Google API keys", () => {
  const keyPattern = /AIza[0-9A-Za-z_-]{20,}/;
  for (const [name, source] of Object.entries(embedded)) {
    assert.doesNotMatch(source, keyPattern, `embedded file has no hard-coded Google API key: ${name}`);
  }
  const scanned = [
    path.join(root, "assets/kai-app.js"),
    path.join(root, "assets/kai-config.js"),
    path.join(root, "copy-hub.html"),
  ];
  for (const file of scanned) assert.doesNotMatch(fs.readFileSync(file, "utf8"), keyPattern, `${path.relative(root, file)} has no literal Google API key`);
  execFileSync(process.execPath, [path.join(root, "scripts/check-sensitive-material.cjs")], { stdio: "pipe" });
});
