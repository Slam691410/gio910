"use strict";

const { applyZeroTrustCors } = require("../lib/zero-trust");
const currentWebBundle = require("../lib/copyhub-web-payload.json");

const SUPABASE_URL = (
  process.env.KAI_SUPABASE_URL || "https://dttclgkjfiwcovvqrckw.supabase.co"
).replace(/\/+$/, "");

const SUPABASE_ANON =
  process.env.KAI_SUPABASE_ANON_KEY ||
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR0dGNsZ2tqZml3Y292dnFyY2t3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU2NTkzNzQsImV4cCI6MjExMTIzNTM3NH0.ozBfRkrgcVUBMfWTmOGhQprvoFLYcIzHr30-AGnlijE";

module.exports = async function handler(req, res) {
  applyZeroTrustCors(req, res, "GET, OPTIONS");
  if (req.method === "OPTIONS") return res.status(204).end();
  try {
    const assetUrl = `${SUPABASE_URL}/rest/v1/gio_web_assets?name=eq.copy-hub-v46.html&select=content_type,body`;
    const r = await fetch(assetUrl, {
      headers: { apikey: SUPABASE_ANON, Authorization: "Bearer " + SUPABASE_ANON },
    });
    const rows = await r.json().catch(() => []);
    if (!r.ok || !Array.isArray(rows) || !rows.length) {
      res.status(502).send("Copy Hub v46 asset belum tersedia di Supabase gio_web_assets.");
      return;
    }
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", "no-store, must-revalidate");
    let html = String(rows[0].body || "");
    // Preserve the live v46 UI and its access controls; replace only its stale
    // embedded web source map with the scanned, repository-synchronized map.
    const marker = /(<script\b[^>]*\bid=["']kai-bundle-web["'][^>]*>)([\s\S]*?)(<\/script\s*>)/i;
    if (!marker.test(html) || typeof currentWebBundle !== "string" || !currentWebBundle) {
      res.status(502).send("Paket Copy Hub belum siap; silakan coba lagi.");
      return;
    }
    html = html.replace(marker, (_all, open, _old, close) => open + currentWebBundle + close);
    if (!html.includes("kai-access.js")) {
      html = html.replace(
        /(<script[^>]*kai-security-v46\.js[^>]*><\/script>)/i,
        '<script src="assets/kai-access.js?v=20261201v853"></script>\n    $1'
      );
    }
    if (!html.includes("kai-kyc-v47.js")) {
      html = html.replace(
        /(<script[^>]*kai-security-v46\.js[^>]*><\/script>)/i,
        '$1\n    <script src="assets/kai-kyc-v47.js?v=20261201v853"></script>'
      );
    }
    res.status(200).send(html);
  } catch (err) {
    res.status(500).send("Kesalahan memuat copy-hub: " + (err && err.message ? err.message : String(err)));
  }
};
