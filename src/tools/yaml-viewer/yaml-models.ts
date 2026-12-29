import type { MaybeRef } from 'vue';
import { get } from '@vueuse/core';

import yaml from 'yaml';

export { formatYaml, stringifyYaml, toIndentSize };

export const minIndentSize = 2;
export const maxIndentSize = 9;
export const indentSizeMessage = `Indent size must be a whole number from ${minIndentSize} to ${maxIndentSize}`;

function formatYaml({
  rawYaml,
  sortKeys = false,
  indentSize = 2,
}: {
  rawYaml: MaybeRef<string>
  sortKeys?: MaybeRef<boolean>
  indentSize?: MaybeRef<number>
}) {
  const indent = get(indentSize);
  if (!Number.isInteger(indent) || indent < minIndentSize || indent > maxIndentSize) {
    throw new RangeError(indentSizeMessage);
  }

  return stringifyYaml(parseWithBareWords(get(rawYaml)), { indent, sortKeys: get(sortKeys) });
}

// Everything on the site that writes YAML goes through here, so text blocks read back unchanged.
function stringifyYaml(value: unknown, { indent = 2, sortKeys = false } = {}) {
  const document = new yaml.Document(value, { sortMapEntries: sortKeys && byWrittenKey });
  quoteMisreadText(document);
  keepLeadingSpaces(document, indent);

  return document.toString({ indent });
}

// YAML 1.1 readers, such as Ansible and PyYAML, take these words for true, false or null, and 12:30:45 for 45045.
const yaml11Words = new Set(['y', 'n', 'yes', 'no', 'on', 'off', 'true', 'false', 'null', '~']);
const clockLike = /^[-+]?\d[\d_]*(?::[0-5]?\d)+(?:\.[\d_]*)?$/;

function isMisreadByYaml11(text: string) {
  return yaml11Words.has(text.toLowerCase()) || clockLike.test(text);
}

// Stands before such text while YAML is formatted, when the file had it without quotes. It then gets none.
const bareMark = '\0bare:';

function withoutMark(text: string) {
  return text.startsWith(bareMark) ? text.slice(bareMark.length) : text;
}

function parseWithBareWords(rawYaml: string): unknown {
  const document = yaml.parseDocument(rawYaml, { intAsBigInt: true });
  if (document.errors.length > 0) {
    throw document.errors[0];
  }
  yaml.visit(document, {
    Scalar(_key, node) {
      if (typeof node.value === 'string' && node.type === 'PLAIN' && !node.tag && isMisreadByYaml11(node.value)) {
        node.value = bareMark + node.value;
      }
    },
  });
  return document.toJS();
}

function quoteMisreadText(document: yaml.Document) {
  yaml.visit(document, {
    Scalar(_key, node) {
      if (typeof node.value !== 'string') {
        return;
      }
      const text = withoutMark(node.value);
      if (isMisreadByYaml11(text)) {
        node.type = text === node.value ? 'QUOTE_DOUBLE' : 'PLAIN';
        node.value = text;
      }
    },
  });
}

function byWrittenKey(a: yaml.Pair, b: yaml.Pair) {
  const [first, second] = [a, b].map(({ key }) => withoutMark(String(yaml.isScalar(key) ? key.value : key)));
  return first < second ? -1 : first > second ? 1 : 0;
}

// A text block that starts with a space must state its indent. The yaml package states 2 at every size, and gets
// it wrong at the top level, so those texts are quoted instead. Its folded blocks also change a text that starts
// with a space or a tab, so the rest use a literal block.
function keepLeadingSpaces(document: yaml.Document, indent: number) {
  yaml.visit(document, {
    Scalar(_key, node) {
      if (typeof node.value !== 'string' || !node.value.includes('\n') || !/^\n*[ \t]/.test(node.value)) {
        return;
      }
      const needsIndent = /^\n* /.test(node.value);
      node.type = needsIndent && (indent !== 2 || node === document.contents) ? 'QUOTE_DOUBLE' : 'BLOCK_LITERAL';
    },
  });
}

// Moves a remembered size that is no longer offered to the nearest one that is.
function toIndentSize(remembered: number) {
  return Number.isFinite(remembered) ? Math.min(maxIndentSize, Math.max(minIndentSize, Math.round(remembered))) : minIndentSize;
}
