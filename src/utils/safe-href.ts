// Returns the value only when it is an absolute http or https URL, so remote data
// can never become a javascript:, data: or other scheme link in the site origin.
export function safeHref(value: string | null | undefined): string | undefined {
  if (typeof value !== 'string' || value.trim() === '') {
    return undefined;
  }
  try {
    const { protocol } = new URL(value);
    return protocol === 'http:' || protocol === 'https:' ? value : undefined;
  }
  catch {
    return undefined;
  }
}
