import { flushPromises, mount } from '@vue/test-utils';
import { createPinia } from 'pinia';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createI18n } from 'vue-i18n';
import KtSelect from '@/components/KtSelect.vue';
import DomainLookup from './domain-lookup.vue';

const registration = { ldhName: 'EXAMPLE.COM', status: [], events: [], entities: [{ roles: ['abuse'], vcardArray: ['vcard', [['tel', {}, 'uri', 'tel:+1.5550100']]] }] };

// Answers every server the page asks. `held` keeps back the comparison's answers for a record type until it is called.
function openPage() {
  const asked: string[] = [];
  const held = new Map<string, (() => void)[]>();
  vi.stubGlobal('fetch', async (url: string) => {
    asked.push(url);
    if (url.includes('rdap.org')) {
      return new Response(JSON.stringify(registration));
    }
    const type = new URL(url).searchParams.get('type')!;
    if (held.has(type)) {
      await new Promise<void>(resolve => held.get(type)!.push(resolve));
    }
    const data = { A: '192.0.2.1', AAAA: '2001:db8::1', MX: '10 mail.example.com.', TXT: '"v=spf1 -all"' }[type] ?? 'other.example.com.';
    const number = { A: 1, AAAA: 28, MX: 15, TXT: 16 }[type] ?? 2;
    return new Response(JSON.stringify({ Status: 0, Answer: [{ name: 'example.com', type: number, TTL: 60, data }] }));
  });
  const page = mount(DomainLookup, { global: { plugins: [createPinia(), createI18n({ legacy: false, locale: 'en', missingWarn: false, fallbackWarn: false })] } });
  const search = async (domain: string) => {
    await page.find('input').setValue(domain);
    await page.find('input').trigger('keyup', { key: 'Enter' });
    await flushPromises();
  };
  const google = () => page.find('[data-test-id="dns-Google"]');
  return { asked, held, page, search, google };
}

describe('domain lookup', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('has one field for the domain, before and after a search', async () => {
    const { page, search } = openPage();
    expect(page.findAll('input[type="text"]')).toHaveLength(1);
    expect(page.find('.dc-terminal').exists()).toBe(false);
    await search('example.com');
    expect(page.findAll('input[type="text"]')).toHaveLength(1);
  });

  it('shows WHOIS, the mail records, and the comparison after one search', async () => {
    const { page, search } = openPage();
    await search('example.com');
    const text = page.text();
    const places = ['EXAMPLE.COM', 'ui.mxRecords', 'ui.spfRecord', 'ui.dkimRecords', 'ui.dmarcRecord', 'ui.dns.title', '192.0.2.1'].map(part => text.indexOf(part));
    expect(places).not.toContain(-1);
    expect(places).toEqual([...places].sort((a, b) => a - b));
  });

  it('compares the name as it was typed, because www can have records of its own', async () => {
    const { asked, search } = openPage();
    await search('https://WWW.Example.com/page?x=1');
    expect(asked).toContain('https://dns.google/resolve?name=www.example.com&type=A');
    expect(asked).toContain('https://rdap.org/domain/example.com');
  });

  it('asks only the two resolvers again when the record type changes', async () => {
    const { asked, page, search, google } = openPage();
    await search('example.com');
    // What is typed but not searched for yet doesn't count.
    await page.find('input').setValue('other.example');
    asked.length = 0;
    page.getComponent(KtSelect).vm.$emit('update:value', 'AAAA');
    await flushPromises();
    expect(asked).toEqual(['https://cloudflare-dns.com/dns-query?name=example.com&type=AAAA', 'https://dns.google/resolve?name=example.com&type=AAAA']);
    expect(google().text()).toContain('2001:db8::1');
  });

  it('keeps the newest answer when an older one comes later', async () => {
    const { held, page, search, google } = openPage();
    await search('example.com');
    held.set('NS', []);
    page.getComponent(KtSelect).vm.$emit('update:value', 'NS');
    await flushPromises();
    page.getComponent(KtSelect).vm.$emit('update:value', 'AAAA');
    await flushPromises();
    held.get('NS')!.forEach(answer => answer());
    await flushPromises();
    expect(google().text()).toContain('2001:db8::1');
  });

  it('shows WHOIS without waiting for a slow resolver', async () => {
    const { held, page, search } = openPage();
    held.set('A', []);
    await search('example.com');
    expect(page.text()).toContain('EXAMPLE.COM');
    expect(page.find('.dc-terminal').text()).toContain('ui.dns.comparing');
  });

  it('shows and dials a phone number that comes as a tel: address', async () => {
    const { page, search } = openPage();
    await search('example.com');
    const phone = page.find('a[href^="tel:"]');
    expect([phone.text(), phone.attributes('href')]).toEqual(['+1.5550100', 'tel:+1.5550100']);
  });

  it('has no comparison for something that is no domain', async () => {
    const { page, search } = openPage();
    await search('example.com');
    await search('example');
    expect(page.find('.dc-terminal').exists()).toBe(false);
  });
});
