// The part of the service worker that decides which page a visitor gets.
// sw.js loads this file first, and vite.config.ts puts a new ?v= on it when it changes.
//
// Pages come from the server. The saved copy is only for being offline, or for
// a very slow connection to a page that was opened before. An old saved copy
// doesn't know new pages, so it must never answer for a page it hasn't seen.

const OPENED = 'kt-opened-pages';
const FROM_OLD_WORKER = 'kt-from-old-worker';
const SLOW = 5000;

// /store/ and /api/ belong to Workers on this zone, and the pages below /setup/ forward to a download.
const notOurs = path => /^\/(?:store|api)\/|^\/setup\/./.test(path);
const isSetup = path => /^\/setup(?:\/|$)/.test(path);
const withoutSlash = path => path.replace(/\/+$/, '') || '/';

async function savedPage(path) {
  const own = await caches.match(`${withoutSlash(path)}/index.html`.replace('//', '/'), { ignoreSearch: true });
  return own ?? caches.match('/index.html', { ignoreSearch: true });
}

async function openPage(request, path) {
  const fromServer = fetch(request, { cache: 'no-cache' });
  try {
    const opened = await caches.open(OPENED);
    const remember = fromServer.then((response) => {
      if (response.ok) {
        return opened.put(withoutSlash(path), new Response(''));
      }
    });
    remember.catch(() => {});

    if (await opened.match(withoutSlash(path))) {
      const slow = new Promise(resolve => setTimeout(resolve, SLOW));
      const saved = await Promise.race([fromServer.then(() => null, () => null), slow.then(() => savedPage(path))]);
      if (saved) {
        return saved;
      }
    }
  }
  catch {
    // Without storage there's no saved copy, and the server still answers.
  }

  try {
    return await fromServer;
  }
  catch (error) {
    const saved = await savedPage(path);
    if (saved) {
      return saved;
    }
    throw error;
  }
}

globalThis.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.mode !== 'navigate' || event.request.method !== 'GET' || url.origin !== globalThis.location.origin || notOurs(url.pathname)) {
    return;
  }
  event.stopImmediatePropagation();
  event.respondWith(openPage(event.request, url.pathname));
});

// The oldest workers saved the whole site, so a setup page among their files
// means that their visitors already get it.
async function savedSiteHasSetup() {
  for (const name of await caches.keys()) {
    const files = await (await caches.open(name)).keys();
    if (files.some(({ url }) => /\/assets\/Setup-[^/]+\.js/.test(url))) {
      return true;
    }
  }
  return false;
}

// Workers from before the setup page answer it with the site's 404, and the
// pages they opened can't help themselves. Only the first worker with this file
// finds no OPENED cache next to an active worker, so this happens once.
globalThis.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    if (globalThis.registration.active && !(await caches.has(OPENED)) && !(await savedSiteHasSetup())) {
      await caches.open(FROM_OLD_WORKER);
    }
  })());
});

globalThis.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    await caches.open(OPENED);
    const replacesOldWorker = await caches.delete(FROM_OLD_WORKER);
    await globalThis.clients.claim();
    if (!replacesOldWorker) {
      return;
    }
    // Nothing can be typed on the setup pages, so only they are loaded again. The
    // address here is the one a tab was opened with, not where it went from there.
    // Waiting for navigate here would block it: it needs this worker to be active.
    for (const client of await globalThis.clients.matchAll({ type: 'window' })) {
      if (isSetup(new URL(client.url).pathname)) {
        client.navigate(client.url).catch(() => {});
      }
    }
  })());
});
