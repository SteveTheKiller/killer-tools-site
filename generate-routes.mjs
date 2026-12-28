/**
 * Post-build script: writes a copy of dist/index.html into each route's folder
 * so GitHub Pages returns 200 instead of 404 for direct URL access.
 * Link previews don't run scripts, so each copy carries its page's own title and text in the file itself.
 *
 * Run after vite build: node generate-routes.mjs
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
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

const front = readFileSync(indexHtml, 'utf8');
const { metadata, pages, tools } = parse(readFileSync('locales/en.yml', 'utf8'));

// These have a form or a picture of their own. Every other page is a tool, with the front page's picture.
const ownPages = {
  '/about': { title: `Killer Tools | ${metadata.aboutTitle}`, description: metadata.aboutDescription },
  '/android': { title: `Killer Tools | ${metadata.androidTitle}`, description: metadata.androidDescription },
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

function pageOf(route) {
  if (ownPages[route]) {
    return ownPages[route];
  }
  const tool = tools[route.slice(1)];
  if (!tool?.title || !tool.description) {
    throw new Error(`locales/en.yml has no title and description for ${route}.`);
  }
  // The language files write a sign that vue-i18n would read as its own as {'|'}.
  const plain = text => text.replace(/\{'([^']*)'\}/g, '$1');
  return { title: `${plain(tool.title)} | Killer Tools`, description: plain(tool.description) };
}

const escapeHtml = text => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

for (const route of routes) {
  const { title, description, image, alt } = pageOf(route);
  let html = front;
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
  tag('property', 'og:url', `https://killertools.net${route}`);
  tag('property', 'og:title', title);
  tag('property', 'og:description', description);
  tag('name', 'twitter:title', title);
  tag('name', 'twitter:description', description);
  if (image) {
    if (!existsSync(join(distDir, image))) {
      throw new Error(`The link preview of ${route} needs public/${image}.`);
    }
    tag('property', 'og:image', `https://killertools.net/${image}`);
    tag('name', 'twitter:image', `https://killertools.net/${image}`);
    tag('name', 'twitter:image:alt', alt);
  }
  const routeDir = join(distDir, route.slice(1));
  mkdirSync(routeDir, { recursive: true });
  writeFileSync(join(routeDir, 'index.html'), html);
}

console.warn(`Route generation complete: ${routes.length} pages, each with its own link preview.`);
