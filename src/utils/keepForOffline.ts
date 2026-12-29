// The service worker saves files when they're used, but on a first visit it
// starts after the page has loaded. Asking for those files once more lets it
// save them, so the first page somebody opens also works offline. They come
// from the browser's own cache.
export function keepForOffline() {
  const files = performance.getEntriesByType('resource')
    .map(({ name }) => new URL(name))
    .filter(({ origin, pathname }) => origin === window.location.origin && /^\/(?:assets|brand)\/.+\.(?:js|css|ttf|woff2|png|svg|webp)$/.test(pathname));

  for (const url of new Set(files.map(String))) {
    fetch(url).catch(() => {});
  }
}
