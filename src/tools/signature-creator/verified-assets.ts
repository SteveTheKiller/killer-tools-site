// Runs a task while every fetch under `base` is checked against a SHA-256 manifest
// compiled into the site. The background remover loads its model and the onnxruntime
// glue code through fetch, so nothing it executes or reads can differ from the pinned files.
export async function withVerifiedAssets<T>(manifest: Record<string, string>, base: string, task: () => Promise<T>): Promise<T> {
  const original = globalThis.fetch;
  const hashes = new Map(Object.entries(manifest));
  const verified: typeof fetch = async (input, init) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    if (!url.startsWith(base)) {
      return original(input, init);
    }
    const path = decodeURIComponent(new URL(url).pathname.slice(new URL(base).pathname.length));
    const expected = hashes.get(path);
    if (!expected) {
      throw new Error(`${path} is not in the asset manifest.`);
    }
    const response = await original(input, init);
    if (!response.ok) {
      return response;
    }
    const bytes = await response.arrayBuffer();
    const digest = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map(b => b.toString(16).padStart(2, '0')).join('');
    if (digest !== expected) {
      throw new Error(`${path} failed its integrity check.`);
    }
    return new Response(bytes, { status: response.status, headers: response.headers });
  };
  globalThis.fetch = verified;
  try {
    return await task();
  }
  finally {
    globalThis.fetch = original;
  }
}
