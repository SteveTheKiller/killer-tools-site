import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { toolCounts, websiteTools } from './toolCounts';

const read = (file: string) => readFileSync(file, 'utf8');
const languages = readdirSync('locales').map(file => file.replace('.yml', ''));
const { hostedTools, hostedOperations } = toolCounts('en');
const desktopLinks = ['killendar', 'killer-notes', 'killer-pdf', 'killer-scan', 'killer-shell', 'killer-bench', 'killer-shot'];

describe('the stated numbers of tools', () => {
  it('counts the tools the site registers', () => {
    const registered = [...read('src/tools/index.ts').matchAll(/^import \{ tool as \w+ \} from '\.\/([^']+)'/gm)].map(([, name]) => name);
    expect(websiteTools).toBe(registered.filter(name => !desktopLinks.includes(name)).length);
  });

  // The texts say "more than 80". The word after the number depends on it in some languages, so a new ten needs new texts.
  it.each(languages)('is still right on the home page in %s', (language) => {
    const { homeDescription } = parse(read(`locales/${language}.yml`)).metadata;
    const said = Number(homeDescription.replace(/[\u09E6-\u09EF]/g, (digit: string) => '০১২৩৪৫৬৭৮৯'.indexOf(digit)).match(/\d+/)[0]);
    expect(websiteTools).toBeGreaterThan(said);
    expect(websiteTools - said).toBeLessThanOrEqual(10);
    if (language === 'en') {
      expect(read('index.html').split(homeDescription).length - 1).toBe(4);
    }
  });

  it.each(languages)('is filled in on the KillerMCP page in %s', (language) => {
    const { intro, hostedBody, cov } = parse(read(`locales/${language}.yml`)).pages.mcp;
    const slots = [intro, hostedBody, cov.hostedBody, cov.installedBody].map(text => text.match(/\{\w+\}/g).sort());
    expect(slots).toEqual([['{installedTools}'], ['{hostedTools}', '{installedOnly}'], ['{hostedOperations}', '{hostedTools}'], ['{installedOperations}', '{installedTools}']]);
    expect(Object.keys(toolCounts(language))).toEqual(expect.arrayContaining(slots.flat().map(slot => slot.slice(1, -1))));
  });

  // Speed Test has no operation, and open_browser_companion_local belongs to no tool.
  const operations = Object.values(JSON.parse(read('mcp/coverage.json'))).flat().length + 1;
  it.each([
    ['README.md', `with ${websiteTools} tools for IT work`],
    ['mcp/README.md', `exposes ${hostedOperations} operations across ${hostedTools} website tools`],
    ['mcp/README.md', `covering ${websiteTools - 1} of the ${websiteTools} website tools`],
    ['mcp/README.md', `all ${hostedOperations} definitions`],
    ['mcp/README.md', `provides ${hostedTools} website tools. The other ${websiteTools - 1 - Number(hostedTools)} `],
    ['mcp/README.md', `test all ${operations} operations`],
    ['mcp/README.md', `their ${hostedOperations} shared operations`],
    ['mcp/README.md', `the same ${hostedOperations} tools`],
    ['mcp/README.md', `the same ${hostedOperations} operations`],
    ['mcp/TOOL_INVENTORY.md', `: ${websiteTools} website tools`],
    ['mcp/TOOL_INVENTORY.md', `exposes ${hostedOperations} operations across ${hostedTools} website tools`],
    ['mcp/TOOL_INVENTORY.md', `the remaining ${websiteTools - 1 - Number(hostedTools)} website tools`],
    ['mcp/TOOL_INVENTORY.md', `${operations} MCP operations provide interfaces for ${websiteTools - 1} of the ${websiteTools} website tools`],
    ['mcp/OPENAI-SUBMISSION.md', `the same ${hostedOperations} public operations`],
    ['mcp/OPENAI-SUBMISSION.md', `checks ${hostedOperations} annotations`],
  ])('is right in %s: %s', (file, text) => {
    expect(read(file)).toContain(text);
  });
});
