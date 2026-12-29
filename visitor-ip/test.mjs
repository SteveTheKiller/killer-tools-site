import assert from "node:assert/strict";
import test from "node:test";
import worker, { handleRequest } from "./src/index.mjs";

const url = "https://killertools.net/api/my-ip";
const cf = { asn: 13335, asOrganization: "Example Net", city: "Chicago", region: "Illinois", country: "US", latitude: "41.8", longitude: "-87.6", postalCode: "60601", timezone: "America/Chicago", tlsVersion: "TLSv1.3" };
function request(init = {}, place = cf) {
  const value = new Request(init.url ?? url, { method: init.method, headers: { "cf-connecting-ip": "203.0.113.7", "user-agent": "private", cookie: "private=1", ...init.headers } });
  Object.defineProperty(value, "cf", { value: place });
  return value;
}

test("the answer has the address, the provider and the place, and nothing else", async () => {
  const response = await handleRequest(request());
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.deepEqual(await response.json(), { address: "203.0.113.7", asn: 13335, provider: "Example Net", city: "Chicago", region: "Illinois", country: "US" });
});
test("what Cloudflare doesn't know is null", async () => {
  for (const place of [{ country: "T1" }, { country: "XX", city: "" }, null]) {
    const answer = await (await handleRequest(request({}, place))).json();
    assert.deepEqual(answer, { address: "203.0.113.7", asn: null, provider: null, city: null, region: null, country: null });
  }
});
test("without an address there is no answer", async () => {
  assert.equal((await handleRequest(new Request(url))).status, 503);
});
test("only the site, its app and a local copy may read it from a page", async () => {
  for (const origin of ["https://killertools.net", "https://www.killertools.net", "https://localhost", "http://localhost:5173", "http://127.0.0.1:4173"]) {
    const response = await handleRequest(request({ headers: { origin } }));
    assert.equal(response.headers.get("access-control-allow-origin"), origin);
    assert.equal(response.headers.get("vary"), "Origin");
  }
  for (const origin of ["https://example.com", "https://killertools.net.example.com", "http://killertools.net", "https://localhost.example.com", "null"])
    assert.equal((await handleRequest(request({ headers: { origin } }))).headers.get("access-control-allow-origin"), null);
});
test("other paths, methods and any query are refused", async () => {
  assert.equal((await handleRequest(request({ url: "https://killertools.net/api/my-ip/x" }))).status, 404);
  assert.equal((await handleRequest(request({ url: url + "?address=192.0.2.1" }))).status, 400);
  const post = await handleRequest(request({ method: "POST" }));
  assert.equal(post.status, 405);
  assert.equal(post.headers.get("allow"), "GET, HEAD");
  assert.equal(await (await handleRequest(request({ method: "HEAD" }))).text(), "");
});
test("nothing is logged, stored or sent on", async () => {
  const calls = [];
  const real = { fetch: globalThis.fetch, log: console.log, error: console.error };
  globalThis.fetch = console.log = console.error = (...values) => calls.push(values);
  try {
    await worker.fetch(request());
  } finally {
    globalThis.fetch = real.fetch;
    console.log = real.log;
    console.error = real.error;
  }
  assert.deepEqual(calls, []);
});
