"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const zlib = require("node:zlib");
const handler = require("../api/copy-hub");
const root = path.resolve(__dirname, "..");
const marker = /(<script\b[^>]*\bid=["']kai-bundle-web["'][^>]*>)([\s\S]*?)(<\/script\s*>)/i;
function response() { return { headers:{}, code:200, setHeader(k,v){this.headers[k]=v}, status(c){this.code=c;return this}, send(v){this.body=v;return this}, end(){return this} }; }

test("public Copy Hub preserves its live interface while serving current web bundle", async () => {
 const oldFetch=global.fetch, live=fs.readFileSync(path.join(root,"copy-hub-v46.html"),"utf8");
 global.fetch=async()=>({ok:true,json:async()=>[{body:live}]});
 try {
  const res=response(); await handler({method:"GET",headers:{}},res); assert.equal(res.code,200);
  assert.match(res.body,/btn-download-zip/); assert.match(res.body,/kai-pay-modal/); assert.match(res.body,/kai-access\.js/);
  const match=res.body.match(marker); assert.ok(match);
  const source=JSON.parse(zlib.gunzipSync(Buffer.from(match[2].replace(/\s+/g,""),"base64")).toString("utf8"));
  for(const [name,text] of Object.entries(source)) assert.equal(text,fs.readFileSync(path.join(root,name),"utf8"),name);
  assert.ok(!('.github/workflows/verify-builds.yml' in source));
 } finally { global.fetch=oldFetch; }
});

test("missing embedded bundle fails closed", async () => {
 const oldFetch=global.fetch; global.fetch=async()=>({ok:true,json:async()=>[{body:'<html>bad</html>'}]});
 try {const res=response();await handler({method:'GET',headers:{}},res);assert.equal(res.code,502)} finally {global.fetch=oldFetch}
});
