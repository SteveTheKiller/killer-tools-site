// Fields in these Open Graph namespaces are whole property names, so they take no og: in front.
const openGraphNamespaces = ['og:', 'article:', 'book:', 'profile:', 'music:', 'video:'];

// What Twitter also takes from the Open Graph fields, when it has no value of its own.
const sharedWithTwitter = ['title', 'description', 'image', 'image:alt'];

export function generateMetaTags(metadata: Record<string, string | undefined>): string {
  const filled = Object.entries(metadata).filter((field): field is [string, string] => !!field[1]);
  const openGraph = filled.filter(([key]) => !key.startsWith('twitter:'));
  const twitter = filled.filter(([key]) => key.startsWith('twitter:'));
  const shared = openGraph
    .filter(([key]) => sharedWithTwitter.includes(key) && !twitter.some(([twitterKey]) => twitterKey === `twitter:${key}`))
    .map(([key, value]): [string, string] => [`twitter:${key}`, value]);

  return [
    toGroup('og meta', 'property', openGraph.map(([key, value]) => [openGraphNamespaces.some(name => key.startsWith(name)) ? key : `og:${key}`, value])),
    toGroup('twitter meta', 'name', [...twitter, ...shared]),
  ].filter(Boolean).join('\n\n');
}

function toGroup(title: string, attribute: 'property' | 'name', fields: [string, string][]) {
  return fields.length === 0
    ? ''
    : [`<!-- ${title} -->`, ...fields.map(([name, value]) => `<meta ${attribute}="${name}" content="${escapeAttribute(value.trim())}" />`)].join('\n');
}

function escapeAttribute(value: string) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
