import { createRouter, createWebHistory, START_LOCATION } from 'vue-router';
import { config } from './config';
import { layouts } from './layouts/index';
import NotFound from './pages/404.page.vue';
import HomePage from './pages/Home.page.vue';
import { tools } from './tools';
import { routes as demoRoutes } from './ui/demo/demo.routes';
import { openSearchPath, searchPathRoute } from './utils/searchPath';

const searchPaths = tools.filter(({ searchExample }) => searchExample).map(({ path }) => path);
openSearchPath(searchPaths);

const toolsRoutes = tools.map(({ path, name, component, ...config }) => ({
  path,
  name,
  component,
  meta: { isTool: true, layout: layouts.toolLayout, name, ...config },
}));
const toolsRedirectRoutes = tools
  .filter(({ redirectFrom }) => redirectFrom && redirectFrom.length > 0)
  .flatMap(
    ({ path, redirectFrom }) => redirectFrom?.map(redirectSource => ({ path: redirectSource, redirect: path })) ?? [],
  );

// Failed dynamic imports strand the router on the old page: corrupted browser
// cache in dev (ERR_CACHE_READ_FAILURE on 304s) or stale hashed chunks on the
// live site after a deploy. A full page load at the target URL recovers both.
// The time is kept for the tab: the reload itself would forget it, and a page
// that was never opened before and is offline would then reload forever.
const chunkReloadKey = 'kt-chunk-reload';
function mayReloadForChunk(): boolean {
  try {
    if (!navigator.onLine || Date.now() - Number(sessionStorage.getItem(chunkReloadKey)) <= 10_000) {
      return false;
    }
    sessionStorage.setItem(chunkReloadKey, String(Date.now()));
    return true;
  }
  catch {
    return false;
  }
}
function isChunkError(err: unknown): boolean {
  return /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Unable to preload CSS/i
    .test(String((err as Error)?.message ?? err));
}

const router = createRouter({
  history: createWebHistory(config.app.baseUrl),
  routes: [
    {
      path: '/',
      name: 'home',
      component: HomePage,
    },
    {
      path: '/about',
      name: 'about',
      component: () => import('./pages/About.vue'),
    },
    {
      path: '/android',
      name: 'android',
      component: () => import('./pages/AndroidApp.vue'),
    },
    {
      path: '/mcp',
      name: 'mcp',
      component: () => import('./pages/Mcp.vue'),
    },
    {
      path: '/setup',
      name: 'setup',
      component: () => import('./pages/Setup.vue'),
    },
    ...toolsRoutes,
    ...toolsRedirectRoutes,
    ...searchPaths.map(searchPathRoute),
    ...(config.app.env === 'development' ? demoRoutes : []),
    { path: '/:pathMatch(.*)*', name: 'NotFound', component: NotFound },
  ],
});

router.onError((error, to) => {
  if (!isChunkError(error)) {
    return;
  }
  // Throttle: never loop reloads if the target chunk is genuinely gone
  if (mayReloadForChunk()) {
    window.location.assign(to.fullPath);
  }
  // Nothing is on the screen yet, and the front page always works.
  else if (router.currentRoute.value === START_LOCATION) {
    router.replace('/');
  }
});

export default router;
