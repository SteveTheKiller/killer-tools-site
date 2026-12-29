import markdownit from 'markdown-it';

const { unescapeAll } = markdownit().utils;

/** Decodes every HTML entity once. What isn't one stays as it is. */
export function unescapeHtmlEntities(text: string): string {
  return text.replace(/&(?:#x[\da-f]+|#\d+|[a-z][a-z\d]*);/gi, entity => unescapeAll(entity));
}
