import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { tools } from './index';

vi.mock('@/plugins/i18n.plugin', () => ({ translate: (key: string) => key }));

const pages = ['/about', '/android', '/mcp', '/setup'];
const listed = readFileSync('vite.config.ts', 'utf8').match(/dynamicRoutes:\s*\[([\s\S]*?)\]/)![1].match(/\/[\w-]+/g)!;

describe('page addresses', () => {
  it('the sitemap lists every tool, and nothing that is gone', () => {
    expect([...listed].sort()).toEqual([...tools.map(({ path }) => path), ...pages].sort());
  });

  it('the old address of a merged tool opens the one that has it now', () => {
    const redirects = Object.fromEntries(tools.flatMap(({ path, redirectFrom }) => redirectFrom?.map(old => [old, path]) ?? []));
    expect(redirects).toMatchObject({
      '/ipv4-address-converter': '/ipv4-subnet-calculator',
      '/whois-checker': '/domain-lookup',
      '/email-dns-checker': '/domain-lookup',
      '/json-to-yaml-converter': '/json-converter',
      '/json-to-toml': '/json-converter',
      '/yaml-to-json-converter': '/yaml-converter',
      '/yaml-to-toml': '/yaml-converter',
      '/toml-to-json': '/toml-converter',
      '/toml-to-yaml': '/toml-converter',
      '/json-to-xml': '/xml-json-converter',
      '/xml-to-json': '/xml-json-converter',
      '/token-generator': '/password-generator',
      '/wifi-qrcode-generator': '/qrcode-generator',
    });
    expect(Object.keys(redirects).filter(old => tools.some(({ path }) => path === old))).toEqual([]);
  });
});
