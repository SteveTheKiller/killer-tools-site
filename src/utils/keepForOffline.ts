import type { Router } from 'vue-router';

// The same cache as in public/sw-pages.js. It holds the addresses only.
const openedPages = 'kt-opened-pages';
const refreshedBuild = '/kt-refreshed-build';

// The service worker saves files when they're used, but on a first visit it
// starts after the page has loaded. Asking for those files once more lets it
// save them, so the first page somebody opens also works offline. They come
// from the browser's own cache.
export function keepForOffline() {
  const files = performance.getEntriesByType('resource')
    .map(({ name }) => new URL(name))
    .filter(({ origin, pathname }) => origin === window.location.origin && /^\/(?:assets|brand)\/.+\.(?:js|css|ttf|woff2|png|svg|webp)$/.test(pathname));

  for (const url of new Set(files.map(String))) {
    // An answer nobody reads stays open in Chrome
    fetch(url).then(answer => answer.blob()).catch(() => {});
  }
}

export function rememberOpenedPages(router: Router) {
  router.afterEach(async (to, _from, failure) => {
    if (failure || to.name === 'NotFound' || !navigator.serviceWorker?.controller) {
      return;
    }
    try {
      await (await caches.open(openedPages)).put(to.path.replace(/\/+$/, '') || '/', new Response(''));
    }
    catch {
      // Without storage the page still works, only not offline.
    }
  });
}

// The files of a page get new names with every build. Loading them once after an
// update saves them again, so the pages somebody has opened keep working offline.
export async function refreshOpenedPages(router: Router, build = import.meta.url) {
  if (!navigator.serviceWorker?.controller || !navigator.onLine) {
    return;
  }
  try {
    const opened = await caches.open(openedPages);
    if (await (await opened.match(refreshedBuild))?.text() === build) {
      return;
    }
    for (const { url } of await opened.keys()) {
      const { pathname } = new URL(url);
      for (const { components } of pathname === refreshedBuild ? [] : router.resolve(pathname).matched) {
        const page = components?.default;
        if (typeof page === 'function') {
          await (page as () => Promise<unknown>)().catch(() => {});
        }
      }
    }
    await opened.put(refreshedBuild, new Response(build));
  }
  catch {
    // Without storage the page still works, only not offline.
  }
}
