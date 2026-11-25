import type { Ref } from 'vue';
import { useStorage } from '@vueuse/core';
import { useRouteQuery } from '@vueuse/router';
import { computed } from 'vue';

export { useQueryParam, useQueryParamOrStorage };

const transformers = {
  number: {
    fromQuery: (value: string) => Number(value),
    toQuery: (value: number) => String(value),
  },
  string: {
    fromQuery: (value: string) => value,
    toQuery: (value: string) => value,
  },
  boolean: {
    fromQuery: (value: string) => value.toLowerCase() === 'true',
    toQuery: (value: boolean) => (value ? 'true' : 'false'),
  },
  object: {
    fromQuery: (value: string) => {
      return JSON.parse(value);
    },
    toQuery: (value: object) => JSON.stringify(value),
  },
};

function useQueryParam<T>({ name, defaultValue }: { name: string, defaultValue: T }) {
  const type = typeof defaultValue;
  const transformer = transformers[type as keyof typeof transformers] ?? transformers.string;

  const proxy = useRouteQuery(name, transformer.toQuery(defaultValue as never));

  return computed<T>({
    get() {
      return transformer.fromQuery(proxy.value) as unknown as T;
    },
    set(value) {
      proxy.value = transformer.toQuery(value as never);
    },
  });
}

// persistQuery: false keeps a value that arrived in the URL out of storage until the user changes it,
// so a crafted link cannot plant a value that comes back on every later visit.
function useQueryParamOrStorage<T>({ name, storageName, defaultValue, persistQuery = true }: { name: string, storageName: string, defaultValue: T, persistQuery?: boolean }): Ref<T> {
  const type = typeof defaultValue;
  const transformer = transformers[type as keyof typeof transformers] ?? transformers.string;

  const storageRef = useStorage(storageName, defaultValue);
  const proxyDefaultValue = transformer.toQuery(defaultValue as never);
  const proxy = useRouteQuery(name, proxyDefaultValue);

  const r = ref(defaultValue) as Ref<T>;
  const fromQuery = Boolean(proxy.value && proxy.value !== proxyDefaultValue);
  let holdQueryValue = fromQuery && !persistQuery;
  const queryText = fromQuery ? proxy.value : undefined;

  watch(
    r,
    (value) => {
      const text = transformer.toQuery(value as never);
      proxy.value = text;
      if (holdQueryValue && text === queryText) {
        return;
      }
      holdQueryValue = false;
      storageRef.value = value as never;
    },
    { deep: true },
  );

  r.value = (fromQuery
    ? transformer.fromQuery(proxy.value) as unknown as T
    : storageRef.value as T) as never;

  return r;
}
