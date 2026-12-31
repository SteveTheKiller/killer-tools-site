import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createMemoryHistory, createRouter } from 'vue-router';
import { followNewBuild } from './newBuild';

const page = { template: '<div />' };

async function siteAt(address: string) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'home', component: page },
      { path: '/json-diff', name: 'json-diff', component: page },
      { path: '/:pathMatch(.*)*', name: 'NotFound', component: page },
    ],
  });
  const load = { assign: vi.fn(), reload: vi.fn() };
  const newBuild = followNewBuild(router, load);
  await router.push(address);
  return { router, load, newBuild };
}

describe('a new build of the site', () => {
  beforeEach(() => sessionStorage.clear());

  it('loads an address again that the old build does not know', async () => {
    const { load, newBuild } = await siteAt('/setup?from=reddit');
    expect(load.reload).not.toHaveBeenCalled();

    newBuild.ready();

    expect(load.reload).toHaveBeenCalledTimes(1);
  });

  it('loads a wrong address again only once', async () => {
    (await siteAt('/nope')).newBuild.ready();
    const again = await siteAt('/nope');
    again.newBuild.ready();
    again.newBuild.ready();

    expect(again.load.reload).not.toHaveBeenCalled();
  });

  it('gives the next unknown address its own try', async () => {
    (await siteAt('/nope')).newBuild.ready();
    const other = await siteAt('/setup');
    other.newBuild.ready();

    expect(other.load.reload).toHaveBeenCalledTimes(1);
  });

  it('leaves the 404 up when the browser cannot remember the try', async () => {
    const { load, newBuild } = await siteAt('/nope');
    const blocked = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    newBuild.ready();
    blocked.mockRestore();

    expect(load.reload).not.toHaveBeenCalled();
  });

  it('never reloads a tool, and loads the next page fresh', async () => {
    const { router, load, newBuild } = await siteAt('/json-diff');
    newBuild.ready();
    expect(load.reload).not.toHaveBeenCalled();
    expect(load.assign).not.toHaveBeenCalled();

    await router.push('/');

    expect(load.assign).toHaveBeenCalledWith('/');
    expect(load.reload).not.toHaveBeenCalled();
  });

  it('leaves a tool alone that puts a search into its address', async () => {
    const { router, load, newBuild } = await siteAt('/json-diff');
    newBuild.ready();

    await router.replace({ query: { q: 'half a wo' } });

    expect(router.currentRoute.value.fullPath).toBe('/json-diff?q=half+a+wo');
    expect(load.assign).not.toHaveBeenCalled();
  });

  it('looks for a new build at once on the 404 page, and not on a tool', async () => {
    const tool = await siteAt('/json-diff');
    const check = vi.fn();
    tool.newBuild.checkWith(check);
    expect(check).not.toHaveBeenCalled();

    await tool.router.push('/nope');
    expect(check).toHaveBeenCalledTimes(1);

    const missing = await siteAt('/nope');
    const checkThere = vi.fn();
    missing.newBuild.checkWith(checkThere);
    expect(checkThere).toHaveBeenCalledTimes(1);
  });
});
