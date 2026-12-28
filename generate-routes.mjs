/**
 * Post-build script: copies dist/index.html into each route's folder
 * so GitHub Pages returns 200 instead of 404 for direct URL access.
 *
 * Run after vite build: node generate-routes.mjs
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';
import { parse } from 'yaml';

// Parse routes from vite.config.ts (single source of truth)
const config = readFileSync('vite.config.ts', 'utf8');
const match = config.match(/dynamicRoutes:\s*\[([\s\S]*?)\]/);
if (!match) {
  console.error('Could not find dynamicRoutes in vite.config.ts');
  process.exit(1);
}

const routes = match[1].match(/'([^']+)'/g).map(r => r.replace(/'/g, ''));
const distDir = join(process.cwd(), 'dist');
const indexHtml = join(distDir, 'index.html');

if (!existsSync(indexHtml)) {
  console.error('dist/index.html not found. Run vite build first.');
  process.exit(1);
}

let created = 0;
for (const route of routes) {
  const routeDir = join(distDir, route.replace(/^\//, ''));
  const target = join(routeDir, 'index.html');
  if (!existsSync(target)) {
    mkdirSync(routeDir, { recursive: true });
    copyFileSync(indexHtml, target);
    created++;
  }
}

// Link previews don't run scripts, so these two pages carry their own title, text, and picture in the file itself.
const { metadata, pages } = parse(readFileSync('locales/en.yml', 'utf8'));
const previews = {
  '/mcp': {
    title: `KillerMCP | ${metadata.mcpTitle}`,
    description: pages.mcp.description,
    image: 'og-mcp.jpg',
    alt: 'KillerMCP: one local MCP server for the Killer apps, killertools.net/mcp',
  },
  '/setup': {
    title: `KillerSetup | ${metadata.setupTitle}`,
    description: `${pages.setup.lead} ${pages.setup.status}`,
    image: 'og-setup.jpg',
    alt: 'KillerSetup: one installer for every Killer app on Windows and Linux, killertools.net/setup',
  },
};

const escapeHtml = text => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

for (const [route, { title, description, image, alt }] of Object.entries(previews)) {
  const url = `https://killertools.net${route}`;
  const picture = `https://killertools.net/${image}`;
  if (!existsSync(join(distDir, image))) {
    throw new Error(`The link preview of ${route} needs public/${image}.`);
  }
  let html = readFileSync(indexHtml, 'utf8');
  const put = (pattern, value) => {
    if (!pattern.test(html)) {
      throw new Error(`index.html has no ${pattern} for the link preview of ${route}.`);
    }
    html = html.replace(pattern, (_, before, after) => `${before}${escapeHtml(value)}${after}`);
  };
  const tag = (attribute, name, value) => put(new RegExp(`(<meta ${attribute}="${name}" content=")[^"]*(")`), value);
  put(/(<title>)[^<]*(<\/title>)/, title);
  tag('itemprop', 'name', title);
  tag('name', 'description', description);
  tag('itemprop', 'description', description);
  tag('property', 'og:url', url);
  tag('property', 'og:title', title);
  tag('property', 'og:description', description);
  tag('property', 'og:image', picture);
  tag('name', 'twitter:title', title);
  tag('name', 'twitter:description', description);
  tag('name', 'twitter:image', picture);
  tag('name', 'twitter:image:alt', alt);
  writeFileSync(join(distDir, route.slice(1), 'index.html'), html);
}

console.warn(`Route generation complete: ${created} routes created, ${routes.length - created} already existed.`);
