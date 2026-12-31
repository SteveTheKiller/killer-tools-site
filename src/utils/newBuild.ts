import type { Router } from 'vue-router';

const browserPage = {
  assign: (url: string) => window.location.assign(url),
  reload: () => window.location.reload(),
};

// Remembered for the tab, so an address that really doesn't exist is loaded
// again once and then keeps its 404. Without storage it's never loaded again.
function isFirstTry(address: string): boolean {
  const key = `kt-new-build:${address}`;
  try {
    if (sessionStorage.getItem(key)) {
      return false;
    }
    sessionStorage.setItem(key, '1');
    return true;
  }
  catch {
    return false;
  }
}

// What an open page does when a new build of the site is ready. Reloading on
// the spot would wipe whatever a tool is showing, so it waits for the next
// route change and loads that page fresh instead: the old build's lazy chunks
// may already be gone from the cache and the server. The 404 page has nothing
// to lose, and the new build may know the address, so it reloads by itself.
export function followNewBuild(router: Router, page = browserPage) {
  let isReady = false;
  let check = () => {};
  const onMissingPage = () => router.currentRoute.value.name === 'NotFound';

  const reloadMissingPage = () => {
    if (isReady && onMissingPage() && isFirstTry(router.currentRoute.value.fullPath)) {
      page.reload();
    }
  };

  router.beforeEach((to, from) => {
    // A search that a tool puts into its address isn't another page
    if (isReady && to.path !== from.path) {
      page.assign(router.resolve(to).href);
      return false;
    }
    return true;
  });
  router.afterEach(() => {
    if (onMissingPage()) {
      check();
      reloadMissingPage();
    }
  });

  return {
    ready() {
      isReady = true;
      reloadMissingPage();
    },
    checkWith(checkForNewBuild: () => void) {
      check = checkForNewBuild;
      if (onMissingPage()) {
        check();
      }
    },
  };
}
