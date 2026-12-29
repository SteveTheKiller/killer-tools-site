import { stringifyJson } from '../../utils/exactJson';

export { convertArrayToCsv, getHeaders };

function getHeaders({ array }: { array: Record<string, unknown>[] }): string[] {
  const headers = new Set<string>();

  array.forEach(item => Object.keys(item).forEach(key => headers.add(key)));

  return Array.from(headers);
}

function serializeValue(value: unknown): string {
  if (value === null) {
    return 'null';
  }

  if (value === undefined) {
    return '';
  }

  // A plain list reads best as one. Anything nested deeper stays the JSON it was.
  if (typeof value === 'object' && !(Array.isArray(value) && value.every(item => item === null || typeof item !== 'object'))) {
    return toField(stringifyJson(value));
  }

  return typeof value === 'number' || typeof value === 'bigint' ? String(value) : toField(String(value));
}

// Quoted the way RFC 4180 says, with an apostrophe before text that a spreadsheet would run as a formula.
function toField(text: string): string {
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

function convertArrayToCsv({ array }: { array: Record<string, unknown>[] }): string {
  const headers = getHeaders({ array });

  const rows = array.map(item => headers.map(header => serializeValue(item[header])));

  return [headers.map(toField).join(','), ...rows].join('\n');
}
