import type { RouteRecordRaw } from 'vue-router';

// killertools.net/cve-lookup/log4shell: what comes after a tool's name is the search. It opens the tool with ?q=, which
// is what stays in the address bar, because the site has a real page there. The button to share copies the short form.

function decode(text: string) {
  try {
    return decodeURIComponent(text);
  }
  catch {
    // A lone percent sign
    return text;
  }
}

/**
 * What an address looks for. From the path as it was written, so that a slash of the search and one at the end of the
 * address stay apart. No tool has a use for a hash, so somebody who typed one was looking for it.
 */
const searchOf = (tool: string, path: string, hash: string) => decode(path.slice(tool.length + 1).replace(/\/+$/, '')) + hash;

/** The route for a tool's searches. The tool reads them from ?q= then, with the limits and checks that it has for it. */
export function searchPathRoute(tool: string): RouteRecordRaw {
  return {
    path: `${tool}/:search(.+)`,
    redirect: ({ path, query, hash }) => {
      const q = searchOf(tool, path, decode(hash));
      return { path: tool, query: q ? { ...query, q } : query, hash: '' };
    },
  };
}

/**
 * Turns the address that the page was opened with into the one with ?q=, before the router starts. The route above would
 * do it too, but only once the tool is loaded, and until then Cloudflare's visit counter would see the search in the path.
 */
export function openSearchPath(tools: string[]) {
  const { pathname, search, hash } = window.location;
  const tool = tools.find(path => pathname.toLowerCase().startsWith(`${path}/`));
  const q = tool && searchOf(tool, pathname, decode(hash));
  if (!q) {
    return;
  }
  const query = new URLSearchParams(search);
  query.set('q', q);
  window.history.replaceState(window.history.state, '', `${tool}?${query}`);
}

/** The short link for what a tool shows. */
export function searchLink(tool: string, { q = '', ...others }: Record<string, string>) {
  // A browser takes . and .. out of a path, even when they are encoded
  const fits = q && !q.split('/').some(part => part === '.' || part === '..');
  // A slash stays one, as in 10.0.0.0/24, but not where a server could drop it
  const slash = /^\/|\/$|\/\//.test(q) ? '%2F' : '/';
  const search = encodeURIComponent(q)
    .replace(/%3A/g, ':')
    .replace(/%2F/g, slash)
    // A sentence or a comment around the link would end it at these
    .replace(/[!'()*]/g, sign => `%${sign.charCodeAt(0).toString(16).toUpperCase()}`);
  const rest = new URLSearchParams(fits || !q ? others : { q, ...others }).toString();
  return `${tool}${fits ? `/${search}` : ''}${rest ? `?${rest}` : ''}`;
}
