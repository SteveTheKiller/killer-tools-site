import type { MaybeRef } from 'vue';
import { get } from '@vueuse/core';
import { parseJson, stringifyJson } from '../../utils/exactJson';

export { formatJson, sortObjectKeys };

function sortObjectKeys<T>(obj: T): T {
  if (typeof obj !== 'object' || obj === null) {
    return obj;
  }

  if (Array.isArray(obj)) {
    return obj.map(sortObjectKeys) as unknown as T;
  }

  return Object.keys(obj)
    .sort((a, b) => a.localeCompare(b))
    .reduce((sortedObj, key) => {
      sortedObj[key] = sortObjectKeys((obj as Record<string, unknown>)[key]);
      return sortedObj;
    }, {} as Record<string, unknown>) as T;
}

function formatJson({
  rawJson,
  sortKeys = true,
  indentSize = 3,
}: {
  rawJson: MaybeRef<string>
  sortKeys?: MaybeRef<boolean>
  indentSize?: MaybeRef<number>
}) {
  const parsedObject = parseJson(get(rawJson));

  return stringifyJson(get(sortKeys) ? sortObjectKeys(parsedObject) : parsedObject, get(indentSize));
}
