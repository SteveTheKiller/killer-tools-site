import coverage from '../../mcp/coverage.json';

// The map lists every website tool with its MCP operations. A name that ends in _local or _private runs only on the user's computer.
const hosted = Object.values(coverage)
  .map(operations => operations.filter(name => !/_(?:local|private)$/.test(name)))
  .filter(operations => operations.length > 0);

const counts = {
  hostedTools: hosted.length,
  hostedOperations: hosted.flat().length,
  // The released KillerMCP, which is behind this site between its releases. Change these three with a KillerMCP release.
  installedTools: 81,
  installedOperations: 94,
  installedOnly: 17,
};

export const websiteTools = Object.keys(coverage).length;

/** The numbers for the texts about KillerMCP, in the digits of the language. */
export function toolCounts(locale: string) {
  const format = new Intl.NumberFormat(locale === 'bn' ? 'bn-u-nu-beng' : 'en');
  return Object.fromEntries(Object.entries(counts).map(([name, count]) => [name, format.format(count)]));
}
