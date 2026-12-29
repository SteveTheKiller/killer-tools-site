// Tells a visitor the address and place Cloudflare sees. Nothing is logged, stored or sent on.
const SITE_ORIGINS = new Set(["https://killertools.net", "https://www.killertools.net", "https://localhost"]);
const LOCAL_ORIGIN = /^http:\/\/(?:localhost|127\.0\.0\.1):\d{1,5}$/;

function answer(request, status, value, extra = {}) {
  const headers = new Headers({
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "x-content-type-options": "nosniff",
    vary: "Origin",
    ...extra,
  });
  // https://localhost is the site's Android app.
  const origin = request.headers.get("origin");
  if (origin && (SITE_ORIGINS.has(origin) || LOCAL_ORIGIN.test(origin))) headers.set("access-control-allow-origin", origin);
  return new Response(request.method === "HEAD" ? null : JSON.stringify(value), { status, headers });
}

export async function handleRequest(request) {
  if (request.method !== "GET" && request.method !== "HEAD")
    return answer(request, 405, { error: "Only GET and HEAD are supported." }, { allow: "GET, HEAD" });
  const url = new URL(request.url);
  if (url.pathname !== "/api/my-ip") return answer(request, 404, { error: "Unknown path." });
  if (url.search) return answer(request, 400, { error: "This address takes no parameters. It only answers for the visitor." });

  const address = request.headers.get("cf-connecting-ip");
  if (!address) return answer(request, 503, { error: "The visitor's address is not available." });
  const place = request.cf ?? {};
  // XX means unknown and T1 means the Tor network.
  const country = /^[A-Z]{2}$/.test(place.country ?? "") && place.country !== "XX" ? place.country : null;
  return answer(request, 200, {
    address,
    asn: Number.isInteger(place.asn) ? place.asn : null,
    provider: place.asOrganization || null,
    city: place.city || null,
    region: place.region || null,
    country,
  });
}

export default { fetch(request) { return handleRequest(request); } };
