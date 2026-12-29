import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';
import { generateMetaTags } from '../../src/tools/meta-tag-generator/meta-tag-generator.service';
import { image, ogSchemas, twitter, website } from '../../src/tools/meta-tag-generator/og-schemas';

const types = ['website', 'article', 'book', 'profile', 'music.song', 'music.album', 'music.playlist', 'music.radio_station', 'video.movie', 'video.episode', 'video.tv_show', 'video.other'] as const;

export function registerMetaTags(server: McpServer) {
  server.registerTool('generate_meta_tags', {
    annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
    description: 'Generate Open Graph and Twitter meta tags using the KillerTools Meta Tag Generator.',
    inputSchema: {
      type: z.enum(types).default('website'),
      fields: z.record(z.string().max(64), z.string().max(1024)).default({}),
    },
  }, async ({ type, fields }) => {
    if (Object.keys(fields).length > 30) {
      return { content: [{ type: 'text' as const, text: 'Too many metadata fields' }], isError: true };
    }
    const sections = [website, image, twitter, ...(ogSchemas[type] ? [ogSchemas[type]] : [])];
    const allowed = new Set(sections.flatMap(section => section.elements.map(element => element.key)));
    const unknown = Object.keys(fields).find(key => !allowed.has(key));
    if (unknown !== undefined) {
      return { content: [{ type: 'text' as const, text: `Unknown metadata field "${unknown}" for the page type ${type}. It takes ${[...allowed].join(', ')}.` }], isError: true };
    }
    const html = generateMetaTags({ type, 'twitter:card': 'summary_large_image', ...fields });
    return html.length > 32_768
      ? { content: [{ type: 'text' as const, text: 'Generated meta tags are too large' }], isError: true }
      : { content: [{ type: 'text' as const, text: JSON.stringify({ html }) }] };
  });
}
