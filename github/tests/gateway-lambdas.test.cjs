"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const gatewayHandler = require("../api/gateway.js");
const cronHandler = require("../api/cron-daily.js");
const connectorsHandler = require("../api/connectors.js");
const opsHandler = require("../api/ops.js");
const investHandler = require("../api/invest.js");
const { shouldCopy } = require("../build.cjs");

function mockRes() {
  const headers = {};
  let statusCode = 200;
  let body = null;
  return {
    headers,
    get statusCode() {
      return statusCode;
    },
    get body() {
      return body;
    },
    setHeader(k, v) {
      headers[String(k).toLowerCase()] = v;
    },
    status(code) {
      statusCode = code;
      return this;
    },
    json(obj) {
      body = obj;
      return this;
    },
    send(val) {
      body = val;
      return this;
    },
    end() {
      return this;
    },
  };
}

describe("RCOS v8.8.0 Vercel 12-Lambda Unified Gateway & Zero-Trust Regression Guard", () => {
  it("contains exactly 12 serverless lambdas in github/api/ (Vercel Hobby cap)", () => {
    const apiDir = path.join(__dirname, "..", "api");
    const jsFiles = fs.readdirSync(apiDir).filter((f) => f.endsWith(".js")).sort();
    assert.deepEqual(jsFiles, [
      "app-js.js",
      "auth.js",
      "connectors.js",
      "copy-hub.js",
      "cron-daily.js",
      "enhancements.js",
      "gateway.js",
      "github.js",
      "hub.js",
      "installer.js",
      "invest.js",
      "ops.js",
    ]);
  });

  it("enforces zero wildcard CORS (*), zero stale jsDelivr @aa5acfc, and zero stale WP domains across all 12 lambdas", () => {
    const apiDir = path.join(__dirname, "..", "api");
    for (const file of fs.readdirSync(apiDir).filter((f) => f.endsWith(".js"))) {
      const src = fs.readFileSync(path.join(apiDir, file), "utf8");
      assert.equal(
        src.includes('"Access-Control-Allow-Origin", "*"') || src.includes("'Access-Control-Allow-Origin', '*'"),
        false,
        `Wildcard CORS found in github/api/${file}`
      );
      assert.equal(
        src.includes("aa5acfc327c478aa47c95f90cffa05eabe491cdf"),
        false,
        `Stale jsDelivr commit found in github/api/${file}`
      );
      assert.equal(
        src.includes("gio910blog.wordpress.com") || src.includes("gio910.wordpress.com"),
        false,
        `Stale WordPress domain found in github/api/${file}`
      );
    }
  });

  it("GET /api/gateway returns v8.8.0 contract, strict CORS, 171/171 FORCE RLS, 16 Edge Functions, and single WordPress site", async () => {
    const res = mockRes();
    await gatewayHandler(
      { method: "GET", headers: { host: "gio910.biz.id", origin: "https://evil.example", "x-forwarded-proto": "https" } },
      res
    );
    assert.equal(res.statusCode, 200);
    assert.equal(res.headers["access-control-allow-origin"], "https://gio910.biz.id");
    assert.equal(res.headers["x-frame-options"], "DENY");
    assert.equal(res.body.ok, true);
    assert.equal(res.body.engine, "rcos-v8.8.0-full-integrated");
    assert.equal(res.body.origin, "https://gio910.biz.id");
    assert.equal(res.body.security_posture.force_rls_tables, "171/171");
    assert.equal(res.body.security_posture.migrations_applied, 82);
    assert.equal(res.body.security_posture.edge_functions_active, 16);
    assert.equal(res.body.security_posture.non_web_assets_blocked, true);
    assert.equal(res.body.single_gateway.decision, "/api/decision");
    assert.equal(res.body.single_gateway.brand, "/api/brand");
    assert.equal(res.body.wordpress_ecosystem.primary_site, "https://gio910gerai.wordpress.com");
    assert.equal(res.body.wordpress_ecosystem.primary_gerai_site, "https://gio910gerai.wordpress.com");
    assert.equal(res.body.wordpress_ecosystem.secondary_blog_site, undefined);
    assert.equal(res.body.wordpress_ecosystem.reserved_domain, undefined);
  });

  it("POST /api/cron/daily rejects unauthenticated calls when RCOS_CRON_SECRET is set", async () => {
    const prev = process.env.RCOS_CRON_SECRET;
    process.env.RCOS_CRON_SECRET = "test-secret-v853";
    try {
      const res = mockRes();
      await cronHandler({ method: "POST", headers: {} }, res);
      assert.equal(res.statusCode, 401);
      assert.equal(res.body.ok, false);
    } finally {
      if (prev === undefined) delete process.env.RCOS_CRON_SECRET;
      else process.env.RCOS_CRON_SECRET = prev;
    }
  });

  it("GET /api/connectors?sub=asset blocks non-web/internal assets with HTTP 403", async () => {
    const blocked = [
      "build-opsi.sh",
      "dao-hybrid-sync.ts",
      "dao-panduan.md",
      "readme-md",
      "app-js-v46-patches-d.json",
      "rollback-safety-2026.js",
      "../.env",
      "foo.secret.js",
    ];
    for (const name of blocked) {
      const res = mockRes();
      await connectorsHandler(
        { method: "GET", query: { sub: "asset", name }, headers: { host: "gio910.biz.id" } },
        res
      );
      assert.equal(res.statusCode, 403, `Expected 403 for blocked asset ${name}`);
      assert.equal(res.body.non_web_assets_blocked, true);
    }
  });

  it("GET /api/connectors?sub=stack-status & stack-file require SSO session (401 anon, 200 authed)", async () => {
    const anonStatus = mockRes();
    await connectorsHandler(
      { method: "GET", query: { sub: "stack-status" }, headers: { host: "gio910.biz.id" } },
      anonStatus
    );
    assert.equal(anonStatus.statusCode, 401);

    const anonFile = mockRes();
    await connectorsHandler(
      { method: "GET", query: { sub: "stack-file", name: "schema.sql" }, headers: { host: "gio910.biz.id" } },
      anonFile
    );
    assert.equal(anonFile.statusCode, 401);

    const authed = mockRes();
    await connectorsHandler(
      {
        method: "GET",
        query: { sub: "stack-status" },
        headers: {
          host: "gio910.biz.id",
          "x-session-token": "11111111-2222-4333-8444-555555555555",
        },
      },
      authed
    );
    assert.equal(authed.statusCode, 200);
    assert.equal(authed.body.ok, true);
    assert.equal(authed.body.files.length, 4);
  });

  it("GET /api/ops/scorecard redacts/rejects unauthenticated requests (HTTP 401)", async () => {
    const res = mockRes();
    await opsHandler({ method: "GET", query: { path: "scorecard" }, headers: {} }, res);
    assert.equal(res.statusCode, 401);
    assert.equal(res.body.public_scorecard, "redacted");
  });

  it("GET /api/invest/workspace requires SSO session token (HTTP 401)", async () => {
    const res = mockRes();
    await investHandler({ method: "GET", query: { path: "workspace" }, headers: {} }, res);
    assert.equal(res.statusCode, 401);
    assert.equal(res.body.invest_workspace_auth, "required");
  });

  it("build.cjs excludes rewrite-managed Zero-Trust assets and non-web files from dist-vercel", () => {
    assert.equal(shouldCopy("assets/kai-holding-os.js"), false);
    assert.equal(shouldCopy("assets/kai-security-v46.js"), false);
    assert.equal(shouldCopy("assets/kai-access.js"), false);
    assert.equal(shouldCopy("assets/kai-enhancements.js"), false);
    assert.equal(shouldCopy("assets/kai-app.js"), false);
    assert.equal(shouldCopy("scripts/build-opsi.sh"), false);
    assert.equal(shouldCopy("README.md"), false);
    // Portal is Supabase rewrite-managed: copying it would shadow the live source.
    assert.equal(shouldCopy("index.html"), false);
    for (const name of ["iklan.html", "info.html", "zoom.html", "member-buku.html"]) {
      assert.equal(shouldCopy(name), false, `${name} must remain rewrite-managed`);
    }
    assert.equal(shouldCopy("assets/tailwind.css"), true);
  });
});

it("asset proxy retries transient failures and does not misreport errors as missing", async () => {
  const original = global.fetch;
  const req = { method: "GET", headers: { host: "gio910.biz.id" }, query: {sub:"asset", name:"index.html"} };
  try {
    let calls = 0;
    global.fetch = async () => ++calls === 1 ? {ok:false,status:503} : {ok:true,status:200,json:async()=>[{content_type:"text/html",body:"restored"}]};
    let res = mockRes(); await connectorsHandler(req,res);
    assert.equal(res.statusCode,200); assert.equal(res.body,"restored"); assert.equal(calls,2);
    calls = 0; global.fetch = async () => { calls++; return {ok:false,status:503}; };
    res = mockRes(); await connectorsHandler(req,res);
    assert.equal(res.statusCode,502); assert.equal(calls,2);
    calls = 0; global.fetch = async () => { calls++; return {ok:false,status:401}; };
    res = mockRes(); await connectorsHandler(req,res);
    assert.equal(res.statusCode,502); assert.equal(calls,1);
  } finally { global.fetch = original; }
});
