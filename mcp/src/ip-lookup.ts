import type { McpServer } from '@modelcontextprotocol/server';
import type { GetJson } from '../../src/tools/ip-lookup/ip-lookup.service';
import { z } from 'zod';
import { lookupAddress, NoRecordError, parseAddress, registryName } from '../../src/tools/ip-lookup/ip-lookup.service';
import { boundedJson } from './domain-lookup';

// A registry sends on addresses that moved, but only to another registry.
export const getFromRegistry: GetJson = async (address) => {
  let url = address;
  for (let redirects = 0; ; redirects++) {
    const response = await fetch(url, {
      headers: { Accept: 'application/rdap+json, application/json' },
      redirect: 'manual',
      signal: AbortSignal.timeout(10_000),
    });
    const location = response.headers.get('location');
    if (response.status >= 300 && response.status < 400 && location) {
      url = new URL(location, url).href;
      if (redirects === 3 || !registryName(url)) {
        throw new Error('The registry sent the lookup somewhere unexpected.');
      }
      continue;
    }
    return { status: response.status, url, data: response.ok ? await boundedJson(response, 262_144) : null };
  }
};

export function registerIpLookup(server: McpServer) {
  server.registerTool('lookup_ip_address', {
    annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: true },
    description: 'Look up who an IPv4 or IPv6 address belongs to, from the registry that gave it out. That is mostly an internet provider, not the person using the address, and registries have no city.',
    inputSchema: { address: z.string().trim().min(2).max(45) },
  }, async ({ address }) => {
    if (!parseAddress(address)) {
      return { content: [{ type: 'text' as const, text: 'Invalid IP address' }], isError: true };
    }
    try {
      return { content: [{ type: 'text' as const, text: JSON.stringify(await lookupAddress(address, getFromRegistry)) }] };
    }
    catch (error) {
      const text = error instanceof NoRecordError ? error.message : 'The registry is unavailable for this address';
      return { content: [{ type: 'text' as const, text }], isError: true };
    }
  });
}
