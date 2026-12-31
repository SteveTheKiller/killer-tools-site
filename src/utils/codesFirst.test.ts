import { mount } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vitest';
import { createI18n } from 'vue-i18n';
import { createMemoryHistory, createRouter } from 'vue-router';
import NdrLookup from '@/tools/exchange-ndr-lookup/exchange-ndr-lookup.vue';
import SkuDecoder from '@/tools/m365-sku-decoder/m365-sku-decoder.vue';
import PortReference from '@/tools/port-protocol-reference/port-protocol-reference.vue';
import ErrorCodes from '@/tools/windows-error-codes/windows-error-codes.vue';
import EventLookup from '@/tools/windows-event-lookup/windows-event-lookup.vue';
import { codesFirst } from './codesFirst';

vi.mock('@/composable/dataI18n', () => ({ useDataI18n: () => (text: string) => text }));

type Entry = Record<string, string | number>;

describe('codes first', () => {
  it('puts the exact code first, then the ones that begin with it, and keeps the rest in order', () => {
    expect(codesFirst([4741, 141, 410, 41, 7], '41', id => [id])).toEqual([41, 410, 4741, 141, 7]);
    expect(codesFirst(['SPE_E5_X', 'SPE_E5'], ' spe_e5 ', id => [id])).toEqual(['SPE_E5', 'SPE_E5_X']);
  });

  // Codes from the whole of each list, 40 or more of them, are searched for and have to be what a visitor sees first.
  it.each([
    ['event', EventLookup, 'id'],
    ['error number', ErrorCodes, 'decimal'],
    ['error hex', ErrorCodes, 'hex'],
    ['bounce code', NdrLookup, 'code'],
    ['license name', SkuDecoder, 'stringId'],
    ['license GUID', SkuDecoder, 'guid'],
    ['port', PortReference, 'port'],
  ])('%s: the exact match stands first', (_, tool, field) => {
    const page = mount(tool, { shallow: true, global: { plugins: [createI18n({ legacy: false, locale: 'en', missingWarn: false, fallbackWarn: false }), createRouter({ history: createMemoryHistory(), routes: [{ path: '/', component: {} }] })] } });
    const state = page.vm as unknown as { search: string, filtered: Record<string, Entry[]>[] };
    const entries = () => state.filtered.flatMap(group => Object.values(group).find(Array.isArray)!);
    const codes = [...new Set(entries().map(entry => String(entry[field])))];
    const step = field === 'port' ? 1 : Math.max(1, Math.floor(codes.length / 40));
    const wrong = codes.filter((_, at) => at % step === 0).filter((code) => {
      state.search = code;
      return String(entries()[0]?.[field]) !== code;
    });
    expect(wrong).toEqual([]);
  }, 60_000);
});
