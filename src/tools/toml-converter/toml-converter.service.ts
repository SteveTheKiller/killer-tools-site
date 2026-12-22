import { parse } from 'iarna-toml-esm';
import { stringifyYaml } from '../yaml-viewer/yaml-models';

// Strings, comments, the marks that tell a key from a value, dates and times, then any other word.
// Strings and comments are matched whole, so a date inside one is never taken for a value. A string
// that never closes still matches once, or every quote in it would start another scan to the end.
const tokens = /"""(?:\\[\s\S]|[^\\])*?(?:"{3,5}|\\?$)|'''[\s\S]*?(?:'{3,5}|$)|"(?:\\.|[^"\\\n])*"?|'[^'\n]*'?|(#[^\n]*)\r(?=\n)|#[^\n]*|[=[\]{},\n]|(\d{4}-\d\d-\d\d(?:[T ]\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)?)?|\d\d:\d\d:\d\d(?:\.\d+)?)|[\w.:+-]+/g;

export function convertToml(text: string, to: 'json' | 'yaml') {
  const value = parseToml(text);
  return to === 'json' ? JSON.stringify(value, null, 2) : stringifyYaml(value);
}

// The TOML package forgets a date's offset, and refuses a date or time without one inside an array or
// inline table. Each date is parsed as a numbered placeholder instead, then swapped for its own text.
export function parseToml(text: string): unknown {
  const written: (string | Date)[] = [];
  const open: string[] = [];
  let inValue = false;
  const marked = text.replace(tokens, (token, comment?: string, date?: string) => {
    if (comment) {
      return comment; // The package refuses a comment that ends in a Windows line ending.
    }
    if (date) {
      const result = inValue ? readDate(date) : undefined;
      return result === undefined ? token : new Date(written.push(result) - 1).toISOString();
    }
    if (token === '=') {
      inValue = true;
    }
    else if (token === ',') {
      inValue = open[open.length - 1] === '[';
    }
    else if (token === '\n' && open.length === 0) {
      inValue = false;
    }
    // Brackets outside a value belong to a table name.
    else if ((token === '[' || token === '{') && inValue) {
      open.push(token);
      inValue = token === '[';
    }
    else if ((token === ']' || token === '}') && open.length > 0) {
      open.pop();
      inValue = true;
    }
    return token;
  });
  const value = parse(marked);
  return written.length === 0 ? value : restoreDates(value, written);
}

function readDate(text: string): string | Date | undefined {
  const [, wallClock, fraction = '', offset = ''] = /^(.*?)(\.\d+)?(Z|[+-]\d\d:\d\d)?$/.exec(text.replace(' ', 'T'))!;
  const full = wallClock.includes('-') ? wallClock.padEnd(19, 'T00:00:00') : `1970-01-01T${wallClock}`;
  const instant = new Date(`${full}${fraction}${offset || 'Z'}`);
  if (Number.isNaN(instant.getTime())) {
    return undefined;
  }
  // JavaScript rolls a date that does not exist, such as February 30, over to a real one.
  if (!new Date(`${full}Z`).toISOString().startsWith(full)) {
    return offset ? instant : undefined;
  }
  // Seven fraction digits and no negative zero offset, the same as KillerMCP.
  return `${wallClock}${fraction.slice(0, 8)}${offset === '-00:00' ? '+00:00' : offset}`;
}

function restoreDates(value: unknown, written: (string | Date)[]): unknown {
  if (value instanceof Date) {
    // The package's own dates and times without an offset are subclasses of Date.
    return Object.getPrototypeOf(value) === Date.prototype ? written[value.getTime()] : value;
  }
  if (typeof value === 'object' && value !== null) {
    const container = value as Record<string, unknown>;
    for (const key of Object.keys(container)) {
      container[key] = restoreDates(container[key], written);
    }
  }
  return value;
}
