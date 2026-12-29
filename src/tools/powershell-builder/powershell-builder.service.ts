// PowerShell reads U+2018 to U+201B as single quotes and U+201C to U+201E as double quotes.
const singleQuotes = /['\u2018-\u201B]/g;

/** Text PowerShell takes exactly as written. */
export function quoteLiteral(value: string): string {
  return `'${value.replace(singleQuotes, '$&$&')}'`;
}

/** A value typed into the builder, which may also be a variable, a script block or already in quotes. */
export function quoteArgument(value: string): string {
  if (/^[${]/.test(value) || /^(?:"[^"`\u201C-\u201E]*"|'[^'\u2018-\u201B]*')$/.test(value)) {
    return value;
  }
  if (/["`\u201C-\u201E]/.test(value)) {
    return quoteLiteral(value);
  }
  return /[\s&()[\]{};,|<>'\u2018-\u201B]/.test(value) ? `"${value}"` : value;
}
