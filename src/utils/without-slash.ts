/** The address of a page as the tools have it. GitHub Pages adds a slash at the end when a page is opened directly. */
export function withoutSlash(path: string) {
  return path.replace(/(.)\/+$/, '$1');
}
