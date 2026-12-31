import type { ComputedRef, MaybeRefOrGetter, Ref } from 'vue';
import type { LocationQuery } from 'vue-router';
import { useDebounceFn } from '@vueuse/core';
import { computed, onMounted, onUnmounted, shallowRef, toValue, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { withoutSlash } from '@/utils/without-slash';

// Keeps what somebody looked for in the page's address, so that it can be shared, and so that Back and Forward work.
// The button for it is in the header of the page (ShareLink.vue).

interface Shared {
  /** What the link has after its question mark. Empty when there's nothing to share. */
  query: ComputedRef<Record<string, string>>
  /** What was looked for, for the title of the page. */
  title: ComputedRef<string>
}

/** The open tool's. A page without a lookup has none. */
export const shared = shallowRef<Shared>();

/** Nobody looks for more, and a link that is longer was made by hand. */
const LONGEST = 200;

type Fits = string[] | ((value: string) => boolean);

interface Options {
  /** What a field may be. Anything else in a link is left out, and the field keeps what it starts with. */
  fits?: Record<string, Fits>
  /** The fields that are written as soon as they change, without an entry in the history. The others wait for `push`. Without this it's all of them. */
  live?: string[]
  /** Runs the search of a link, or of Back and Forward. `empty` when the address has none. */
  onArrive?: (empty: boolean) => void
  /** Something that never goes into the address by itself, such as somebody's own IP address, and only into a link that is asked for. */
  onlyByButton?: MaybeRefOrGetter<Record<string, string> | undefined>
}

/** `fields` has the short names of the address, and the field for each. The first one is what the title of the page says. */
export function useShareLink(fields: Record<string, Ref<string>>, { fits = {}, live, onArrive, onlyByButton }: Options = {}) {
  const route = useRoute();
  const router = useRouter();
  const path = withoutSlash(route.path);
  const names = Object.keys(fields);
  const liveNames = live ?? names;
  const starts = Object.fromEntries(names.map(name => [name, fields[name].value]));

  const isOpen = () => withoutSlash(route.path) === path;
  /** What an address has for this tool, without what its fields can't be. */
  const pick = (query: LocationQuery) => Object.fromEntries(names.flatMap((name) => {
    const given = query[name];
    const value = typeof given === 'string' ? given.trim().slice(0, LONGEST) : '';
    const allowed = fits[name];
    return value && (!allowed || (Array.isArray(allowed) ? allowed.includes(value) : allowed(value))) ? [[name, value]] : [];
  })) as Record<string, string>;
  const same = (a: Record<string, string>, b: Record<string, string>) => names.every(name => (a[name] ?? '') === (b[name] ?? ''));

  /** What the fields of these names have, without those that are as they start. */
  function current(which: string[]) {
    // A list that was cleared has nothing in it, not even an empty text
    return Object.fromEntries(which.map(name => [name, String(fields[name].value ?? '').trim().slice(0, LONGEST)]).filter(([name, value]) => value && value !== starts[name]));
  }

  function read() {
    const query = pick(route.query);
    for (const name of names) {
      fields[name].value = query[name] ?? starts[name];
    }
    return Object.keys(query).length === 0;
  }

  // What this page wrote itself is no news to it
  let written = pick(route.query);
  function write(query: Record<string, string>, how: 'push' | 'replace') {
    if (!isOpen() || same(query, pick(route.query))) {
      return;
    }
    written = query;
    router[how]({ query });
  }

  const writeLive = useDebounceFn(() => {
    const waiting = names.filter(name => !liveNames.includes(name));
    const kept = pick(route.query);
    write({ ...Object.fromEntries(waiting.filter(name => kept[name]).map(name => [name, kept[name]])), ...current(liveNames) }, 'replace');
  }, 400);

  if (!read() && onArrive) {
    onMounted(() => onArrive(false));
  }
  watch(liveNames.map(name => fields[name]), writeLive);
  watch(() => route.query, (query) => {
    if (!isOpen() || same(pick(query), written)) {
      return;
    }
    written = pick(query);
    const empty = read();
    onArrive?.(empty);
  });

  const mine: Shared = {
    query: computed(() => toValue(onlyByButton) ?? (isOpen() ? pick(route.query) : {})),
    title: computed(() => (isOpen() ? pick(route.query)[names[0]] ?? '' : '')),
  };
  shared.value = mine;
  onUnmounted(() => {
    // The next tool may already have put its own there
    if (shared.value === mine) {
      shared.value = undefined;
    }
  });

  return {
    /** Puts a search into the address, as a page of its own in the history. */
    push: () => write(current(names), 'push'),
  };
}
