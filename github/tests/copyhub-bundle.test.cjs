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

// Exercise the downloaded source tree in isolation; a require from the repo
// would accidentally conceal missing files in the exported bundle.
test("embedded API modules have their runtime files in the exported tree", () => {
  const os = require("node:os");
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), "gio-copyhub-"));
  try {
    for (const [name, source] of Object.entries(embedded)) {
      const dest = path.resolve(temp, name);
      assert.ok(dest.startsWith(`${temp}${path.sep}`));
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, source);
    }
    for (const file of ["api/app-js.js", "api/connectors.js", "api/copy-hub.js", "api/enhancements.js", "api/installer.js"]) {
      assert.equal(typeof require(path.join(temp, file)), "function", `${file} loads in isolation`);
    }
    for (const file of ["assets/kai-app.js", "assets/kai-backend.js", "assets/kai-enhancements.js"])
      assert.ok(fs.statSync(path.join(temp, file)).isFile(), `${file} exists for offline fallback`);
  } finally { fs.rmSync(temp, {recursive:true, force:true}); }
});
