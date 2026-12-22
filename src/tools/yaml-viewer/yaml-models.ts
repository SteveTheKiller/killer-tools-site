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

  return stringifyYaml(yaml.parse(get(rawYaml)), { indent, sortKeys: get(sortKeys) });
}

// Everything on the site that writes YAML goes through here, so text blocks read back unchanged.
function stringifyYaml(value: unknown, { indent = 2, sortKeys = false } = {}) {
  const document = new yaml.Document(value, { sortMapEntries: sortKeys });
  keepLeadingSpaces(document, indent);

  return document.toString({ indent });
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
