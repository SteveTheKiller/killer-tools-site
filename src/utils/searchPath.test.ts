import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createMemoryHistory, createRouter } from 'vue-router';
import { parse } from 'yaml';
import { openSearchPath, searchLink, searchPathRoute } from './searchPath';

const page = { render: () => null };
async function open(address: string) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/tool', name: 'tool', component: page },
      { path: '/plain', name: 'plain', component: page },
      searchPathRoute('/tool'),
      { path: '/:pathMatch(.*)*', name: 'NotFound', component: page },
    ],
  });
  await router.push(address);
  const { name, path, query, hash } = router.currentRoute.value;
  expect(hash).toBe('');
  return { name, path, query };
}

describe('a search in the path', () => {
  it.each([
    ['/tool/log4shell', 'log4shell'],
    ['/tool/example.com', 'example.com'],
    ['/tool/example.com/', 'example.com'],
    ['/tool/access%20denied', 'access denied'],
    ['/tool/10.0.0.0/24', '10.0.0.0/24'],
    ['/tool/10.0.0.0%2F24', '10.0.0.0/24'],
    ['/tool/C++', 'C++'],
    ['/tool/C%23', 'C#'],
    ['/tool/error#5', 'error#5'],
    ['/tool/why%3F', 'why?'],
    ['/tool/100%25', '100%'],
    ['/tool/100%', '100%'],
    ['/tool/a%252Fb', 'a%2Fb'],
    ['/tool/%D0%BF%D0%B0%D1%80%D0%BE%D0%BB%D1%8C', 'пароль'],
    ['/tool/パスワード', 'パスワード'],
    ['/Tool/log4shell', 'log4shell'],
  ])('%s looks for %s', async (address, q) => {
    expect(await open(address)).toEqual({ name: 'tool', path: '/tool', query: { q } });
  });

  it('keeps the other fields, and the path wins over a second search', async () => {
    expect((await open('/tool/lodash?range=all&q=other')).query).toEqual({ q: 'lodash', range: 'all' });
  });

  it('leaves the tool itself and its older links alone', async () => {
    expect(await open('/tool')).toEqual({ name: 'tool', path: '/tool', query: {} });
    expect(await open('/tool/')).toMatchObject({ name: 'tool', query: {} });
    expect(await open('/tool//')).toEqual({ name: 'tool', path: '/tool', query: {} });
    expect(await open('/tool?q=log4shell')).toEqual({ name: 'tool', path: '/tool', query: { q: 'log4shell' } });
  });

  it('is nothing a tool without a search has, or a tool that is not there', async () => {
    expect((await open('/plain/log4shell')).name).toBe('NotFound');
    expect((await open('/nothing/log4shell')).name).toBe('NotFound');
    expect((await open('/toolbox/log4shell')).name).toBe('NotFound');
  });
});

describe('the address a page is opened with', () => {
  it.each([
    ['/tool/log4shell', '/tool?q=log4shell'],
    ['/tool/10.0.0.0/24?range=all', '/tool?range=all&q=10.0.0.0%2F24'],
    ['/tool/C%2B%2B', '/tool?q=C%2B%2B'],
    ['/tool/error#5', '/tool?q=error%235'],
    ['/tool/', '/tool/'],
    ['/tool?q=log4shell', '/tool?q=log4shell'],
    ['/toolbox/log4shell', '/toolbox/log4shell'],
    ['/nothing/log4shell', '/nothing/log4shell'],
  ])('%s becomes %s at once', (address, now) => {
    window.history.replaceState(null, '', address);
    openSearchPath(['/other', '/tool']);
    expect(window.location.pathname + window.location.search + window.location.hash).toBe(now);
  });
});

describe('the link of the button', () => {
  it.each([
    [{ q: 'log4shell' }, '/tool/log4shell'],
    [{ q: 'example.com' }, '/tool/example.com'],
    [{ q: '10.0.0.0/24' }, '/tool/10.0.0.0/24'],
    [{ q: '00:1B:63' }, '/tool/00:1B:63'],
    [{ q: 'cat & dog' }, '/tool/cat%20%26%20dog'],
    [{ q: 'C# (x)' }, '/tool/C%23%20%28x%29'],
    [{ q: 'lodash', range: 'all' }, '/tool/lodash?range=all'],
    [{ protocol: 'UDP' }, '/tool?protocol=UDP'],
    // A browser takes these out of a path
    [{ q: '..' }, '/tool?q=..'],
    [{ q: 'a/../b' }, '/tool?q=a%2F..%2Fb'],
  ])('%o is %s', (query, link) => {
    expect(searchLink('/tool', query as Record<string, string>)).toBe(link);
  });

  it.each(['log4shell', '10.0.0.0/24', 'C++', 'C#', 'a?b=c&d', '100%', '%2F', 'AC/DC/', '/etc//hosts', 'пароль', 'パスワード 🔑', '..', './x', 'it\'s (fine)!*', '\\\\server\\share', 'HKLM\\Software'])('brings back exactly %s', async (q) => {
    expect((await open(searchLink('/tool', { q, range: 'all' }))).query).toEqual({ q, range: 'all' });
  });
});

describe('the tools with a search in their address', () => {
  // Read from the files, because the tools bring every language with them
  const tools = readdirSync('src/tools', { withFileTypes: true }).filter(entry => entry.isDirectory() && existsSync(`src/tools/${entry.name}/index.ts`)).map(({ name }) => {
    const code = readFileSync(`src/tools/${name}/index.ts`, 'utf8');
    const views = readdirSync(`src/tools/${name}`).filter(file => file.endsWith('.vue')).map(file => readFileSync(`src/tools/${name}/${file}`, 'utf8')).join('');
    return { path: code.match(/^ {2}path: '([^']+)'/m)![1], example: code.match(/^ {2}searchExample: '([^']+)'/m)?.[1], shares: views.includes('useShareLink(') };
  });

  it('are all that keep their search there, each with an example of its own', () => {
    expect(tools.filter(({ shares }) => shares)).toHaveLength(13);
    expect(tools.filter(({ shares, example }) => shares !== !!example)).toEqual([]);
    expect(tools.filter(({ example }) => example && /killer|killendar/i.test(example))).toEqual([]);
  });

  it('have the small line in every language', () => {
    const tips = readdirSync('locales').map(file => parse(readFileSync(`locales/${file}`, 'utf8')).components.shareLink.tip);
    expect(tips).toHaveLength(30);
    expect(tips.filter(tip => !/[:：]$/.test(tip ?? ''))).toEqual([]);
    expect(new Set(tips).size).toBe(30);
  });

  it('have no page or file below them', () => {
    const routes = readFileSync('vite.config.ts', 'utf8').match(/dynamicRoutes:\s*\[([\s\S]*?)\]/)![1].match(/'([^']+)'/g)!.map(route => route.slice(1, -1));
    for (const { path } of tools.filter(({ example }) => example)) {
      expect([...routes, ...tools.map(tool => tool.path)].filter(route => route.startsWith(`${path}/`)), path).toEqual([]);
      expect(existsSync(`public${path}`), path).toBe(false);
    }
  });
});
