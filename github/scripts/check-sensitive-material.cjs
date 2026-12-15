"use strict";

/** Fail closed on common live credential formats, including gzip-packed bundles. */
const fs = require("node:fs");
const path = require("node:path");
const zlib = require("node:zlib");

const ROOT = path.resolve(__dirname, "..");
const REPO_ROOT = path.resolve(ROOT, "..");
const SENSITIVE = [
  ["Google API key", /AIza[0-9A-Za-z_-]{20,}/g],
  ["GitHub token", /(?:gh[pousr]_[A-Za-z0-9_]{30,}|github_pat_[A-Za-z0-9_]{30,})/g],
  ["Slack token", /xox[baprs]-[A-Za-z0-9-]{20,}/g],
  ["AWS access key id", /AKIA[0-9A-Z]{16}/g],
];
const SKIP_DIRS = new Set([".git", "node_modules", "dist", "dist-vercel", "dist-opsi1", "dist-opsi3", "dist-opsi4", "dist-opsi5", "dist-blog"]);
const findings = [];

function inspect(label, text) {
  for (const [kind, pattern] of SENSITIVE) {
    pattern.lastIndex = 0;
    if (pattern.test(text)) findings.push(`${kind} pattern found in ${label}`);
  }
}

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory() && SKIP_DIRS.has(entry.name)) continue;
    const filePath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(filePath);
      continue;
    }
    if (!entry.isFile()) continue;
    const bytes = fs.readFileSync(filePath);
    if (bytes.includes(0)) continue;
    const text = bytes.toString("utf8");
    const relative = path.relative(REPO_ROOT, filePath);
    inspect(relative, text);

    if (/\.html?$/i.test(entry.name)) {
      for (const match of text.matchAll(/<script\b[^>]*\bid=["']kai-bundle-[^"']+["'][^>]*>([\s\S]*?)<\/script\s*>/gi)) {
        try {
          const decoded = zlib.gunzipSync(Buffer.from(match[1].replace(/\s+/g, ""), "base64")).toString("utf8");
          inspect(`${relative}#decoded-kai-bundle`, decoded);
        } catch (error) {
          findings.push(`Could not inspect embedded gzip bundle in ${relative}: ${error.message}`);
        }
      }
    }
  }
}

walk(REPO_ROOT);
if (findings.length) {
  console.error("Sensitive-material scan failed:");
  for (const item of new Set(findings)) console.error(`- ${item}`);
  process.exit(1);
}
console.log("Sensitive-material scan passed (repository text and embedded gzip bundles).");
