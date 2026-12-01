const { test, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const handler = require('../api/github');

const originalFetch = global.fetch;
const originalEnv = { ...process.env };

afterEach(() => {
  global.fetch = originalFetch;
  delete process.env.GITHUB_TOKEN;
  delete process.env.GH_TOKEN;
  delete process.env.GIO910_MASTER_KEY;
  Object.assign(process.env, originalEnv);
});

async function request(method = 'GET', opts = {}) {
  const res = {
    headers: {},
    setHeader(k, v) { this.headers[k] = v; },
    status(n) { this.code = n; return this; },
    json(data) { this.body = data; return this; },
  };
  await handler({ method, headers: opts.headers || {}, query: opts.query || {}, body: opts.body }, res);
  return res;
}

test('returns verified public repository status without credentials', async () => {
  delete process.env.GITHUB_TOKEN;
  delete process.env.GH_TOKEN;
  global.fetch = async (url, options) => {
    assert.equal(url, 'https://api.github.com/repos/Slam691410/gio910');
    assert.equal(options.headers.Authorization, undefined);
    return { ok: true, json: async () => ({ full_name: 'Slam691410/gio910', default_branch: 'main', private: false }) };
  };
  const r = await request();
  assert.equal(r.code, 200);
  assert.equal(r.body.defaultBranch, 'main');
  assert.equal(r.body.mode, 'public-read-only');
  assert.equal(r.body.writeReady, false);
  assert.equal(r.headers['Cache-Control'], 'no-store');
});

test('reports upstream errors and mismatched repository without claiming connectivity', async () => {
  delete process.env.GITHUB_TOKEN;
  global.fetch = async () => ({ ok: false, status: 403 });
  let r = await request();
  assert.equal(r.code, 502);
  assert.equal(r.body.upstreamStatus, 403);

  global.fetch = async () => ({ ok: true, json: async () => ({ full_name: 'wrong/repo', private: false }) });
  r = await request();
  assert.equal(r.code, 502);

  global.fetch = async () => { throw new Error('timeout'); };
  r = await request();
  assert.equal(r.code, 502);
});

test('rejects writes in public-read-only mode without calling GitHub', async () => {
  delete process.env.GITHUB_TOKEN;
  delete process.env.GH_TOKEN;
  global.fetch = async () => { throw new Error('must not call GitHub'); };
  const r = await request('POST');
  assert.equal(r.code, 405);
  assert.equal(r.headers.Allow, 'GET');
});

test('supports authenticated full-access read and RBAC-guarded write when GITHUB_TOKEN is configured', async () => {
  process.env.GITHUB_TOKEN = 'ghp_test_token_123';
  process.env.GIO910_MASTER_KEY = 'master_test_secret';

  // Unauthorized POST is blocked with 403
  global.fetch = async () => { throw new Error('must not call GitHub without admin auth'); };
  let r = await request('POST', { body: { action: 'create_issue', title: 'Test' } });
  assert.equal(r.code, 403);

  // Authorized POST creates issue with Bearer token
  global.fetch = async (url, options) => {
    assert.equal(url, 'https://api.github.com/repos/Slam691410/gio910/issues');
    assert.equal(options.headers.Authorization, 'Bearer ghp_test_token_123');
    assert.equal(options.method, 'POST');
    return { ok: true, status: 201, json: async () => ({ number: 99, html_url: 'https://github.com/Slam691410/gio910/issues/99' }) };
  };
  r = await request('POST', {
    headers: { 'x-master-key': 'master_test_secret' },
    body: { action: 'create_issue', title: 'Audit Issue', body: 'Details' },
  });
  assert.equal(r.code, 201);
  assert.equal(r.body.ok, true);
  assert.equal(r.body.result.number, 99);
});
