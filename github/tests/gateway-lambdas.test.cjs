"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const gatewayHandler = require("../api/gateway.js");
const cronHandler = require("../api/cron-daily.js");
const connectorsHandler = require("../api/connectors.js");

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
  };
}

describe("RCOS v8.5.3 Vercel 12-Lambda Unified Gateway", () => {
  it("contains all 12 serverless lambdas in github/api/", () => {
    const apiDir = path.join(__dirname, "..", "api");
    const expected = [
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
    ];
    for (const file of expected) {
      assert.equal(fs.existsSync(path.join(apiDir, file)), true, `Missing lambda ${file}`);
    }
  });

  it("GET /api/gateway returns v8.5.3 contract, 128/128 FORCE RLS, and WordPress map", async () => {
    const res = mockRes();
    await gatewayHandler(
      { method: "GET", headers: { host: "gio910.biz.id", "x-forwarded-proto": "https" } },
      res
    );
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.ok, true);
    assert.equal(res.body.engine, "rcos-v8.5.3-full-integrated");
    assert.equal(res.body.origin, "https://gio910.biz.id");
    assert.equal(res.body.security_posture.force_rls_tables, "128/128");
    assert.equal(res.body.security_posture.migrations_applied, 56);
    assert.equal(res.body.wordpress_ecosystem.primary_gerai_site, "https://gio910gerai.wordpress.com");
    assert.equal(res.body.wordpress_ecosystem.reserved_domain, "https://gio910.wordpress.com");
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

  it("GET /api/connectors?sub=stack-status returns v8.5.3 stack files with gio910.biz.id", async () => {
    const res = mockRes();
    await connectorsHandler(
      { method: "GET", query: { sub: "stack-status" }, headers: { host: "gio910.biz.id" } },
      res
    );
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.ok, true);
    assert.equal(res.body.files.length, 4);
  });
});
