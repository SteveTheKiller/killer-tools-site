import { parse } from 'iarna-toml-esm';
import { stringify as stringifyYaml } from 'yaml';

// Strings and comments come first, so a date inside one is never taken for a value.
const stringsCommentsAndOffsetDates = /"""(?:\\[\s\S]|[^\\])*?"{3,5}|'''[\s\S]*?'{3,5}|"(?:\\.|[^"\\\n])*"|'[^'\n]*'|#.*|(\d{4}-\d\d-\d\d)[T ](\d\d:\d\d:\d\d)(\.\d+)?(Z|[+-]\d\d:\d\d)/g;

export function convertToml(text: string, to: 'json' | 'yaml') {
  const value = parseToml(text);
  return to === 'json' ? JSON.stringify(value, null, 2) : stringifyYaml(value);
}

// The TOML package turns a date with an offset into UTC and forgets the offset. Each one is parsed
// as a numbered placeholder date instead, then swapped for the text it had in the source.
function parseToml(text: string): unknown {
  const written: (string | Date)[] = [];
  const marked = text.replace(stringsCommentsAndOffsetDates, (match, date?: string, time?: string, fraction = '', offset?: string) => {
    const wallClock = `${date}T${time}`;
    const instant = new Date(`${wallClock}${fraction}${offset}`);
    if (!date || Number.isNaN(instant.getTime())) {
      return match;
    }
    // JavaScript rolls a date that does not exist, such as February 30, over to a real one.
    const exists = new Date(`${wallClock}Z`).toISOString().startsWith(wallClock);
    // Seven fraction digits and no negative zero offset, the same as KillerMCP.
    written.push(exists ? `${wallClock}${fraction.slice(0, 8)}${offset === '-00:00' ? '+00:00' : offset}` : instant);
    return new Date(written.length - 1).toISOString();
  });
  const value = parse(text); // Reports errors against the text as written.
  return written.length === 0 ? value : restoreDates(parse(marked), written);
}

function restoreDates(value: unknown, written: (string | Date)[]): unknown {
  if (value instanceof Date) {
    // Dates and times without an offset are subclasses of Date.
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
