// How well a query matches an entry's own numbers or codes: 0 is the exact code, 1 the start of one, 2 anything else.
export function codeRank(query: string, codes: (string | number)[]) {
  const wanted = query.trim().toLowerCase();
  const own = codes.map(code => String(code).toLowerCase());
  if (own.includes(wanted)) {
    return 0;
  }
  return own.some(code => code.startsWith(wanted)) ? 1 : 2;
}

// The entry with exactly that code first, then the ones that begin with it, then every other match in the order it came. KillerMCP lists them the same way.
export function codesFirst<T>(matches: T[], query: string, codes: (entry: T) => (string | number)[]) {
  return matches
    .map(entry => ({ entry, rank: codeRank(query, codes(entry)) }))
    .sort((a, b) => a.rank - b.rank)
    .map(({ entry }) => entry);
}
