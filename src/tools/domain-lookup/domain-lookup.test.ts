import { flushPromises, mount } from '@vue/test-utils';
import { createPinia } from 'pinia';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createI18n } from 'vue-i18n';
import { createMemoryHistory, createRouter } from 'vue-router';
import DomainLookup from './domain-lookup.vue';

const registration = { ldhName: 'EXAMPLE.COM', status: [], events: [], entities: [{ roles: ['abuse'], vcardArray: ['vcard', [['tel', {}, 'uri', 'tel:+1.5550100']]] }] };

const numbers: Record<string, number> = { A: 1, NS: 2, CNAME: 5, MX: 15, TXT: 16, AAAA: 28, SRV: 33, CAA: 257 };
const records: Record<string, string[]> = { A: ['192.0.2.2', '192.0.2.1'], AAAA: ['2001:db8::1'], MX: ['20 mx2.example.com.', '5 mx1.example.com.'], TXT: ['"v=spf1 -all"'], NS: ['ns1.example.com.'] };
interface Reply { Status: number, Answer?: { name: string, type: number, TTL: number, data: string }[] }
const reply = (type: string, data: string[] = []): Reply => ({ Status: 0, Answer: data.map(text => ({ name: 'example.com', type: numbers[type], TTL: 60, data: text })) });

// Answers every server the page asks. `answer` can give a resolver another answer, or null when the network blocks it.
function openPage(answer: (question: { google: boolean, name: string, type: string }) => Reply | null | undefined | Promise<Reply> = () => undefined) {
  const asked: string[] = [];
  vi.stubGlobal('fetch', async (url: string) => {
    asked.push(url);
    if (url.includes('rdap.org')) {
      return new Response(JSON.stringify(registration));
    }
    const { searchParams, hostname } = new URL(url);
    const type = searchParams.get('type')!;
    const own = await answer({ google: hostname === 'dns.google', name: searchParams.get('name')!, type });
    if (own === null) {
      throw new TypeError('Failed to fetch');
    }
    return new Response(JSON.stringify(own ?? reply(type, records[type])));
  });
  const page = mount(DomainLookup, { global: { plugins: [createPinia(), createI18n({ legacy: false, locale: 'en', missingWarn: false, fallbackWarn: false }), createRouter({ history: createMemoryHistory(), routes: [{ path: '/', component: {} }] })] } });
  const search = async (domain: string) => {
    await page.find('input').setValue(domain);
    await page.find('input').trigger('keyup', { key: 'Enter' });
    await flushPromises();
  };
  const part = (id: string) => page.find(`[data-test-id="dns-${id}"]`);
  const text = (id: string) => part(id).text().replace(/tools\.domain-lookup\.ui\.dns\./g, '');
  return { asked, page, search, part, text };
}

describe('domain lookup', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('has one field for the domain and nothing else to set, before and after a search', async () => {
    const { page, search } = openPage();
    expect(page.findAll('input')).toHaveLength(1);
    expect(page.find('.dc-terminal').exists()).toBe(false);
    await search('example.com');
    expect(page.findAll('input')).toHaveLength(1);
    expect(page.findAll('.dc-terminal button, .dc-terminal [role="combobox"], .dc-terminal select')).toHaveLength(0);
  });

  it('shows WHOIS, the mail records, and the comparison after one search', async () => {
    const { page, search } = openPage();
    await search('example.com');
    const text = page.text();
    const places = ['EXAMPLE.COM', 'ui.mxRecords', 'ui.spfRecord', 'ui.dkimRecords', 'ui.dmarcRecord', 'ui.dns.title', '192.0.2.1'].map(part => text.indexOf(part));
    expect(places).not.toContain(-1);
    expect(places).toEqual([...places].sort((a, b) => a - b));
  });

  it('asks both resolvers for every record type of the name as it was typed, because www can have records of its own', async () => {
    const { asked, search } = openPage();
    await search('https://WWW.Example.com/page?x=1');
    for (const type of ['A', 'AAAA', 'MX', 'TXT', 'CNAME', 'NS', 'CAA', 'SRV']) {
      expect(asked).toContain(`https://cloudflare-dns.com/dns-query?name=www.example.com&type=${type}`);
      expect(asked).toContain(`https://dns.google/resolve?name=www.example.com&type=${type}`);
    }
    expect(asked).toContain('https://rdap.org/domain/example.com');
  });

  it('names what it compares only when that is not the domain WHOIS shows', async () => {
    const { page, search } = openPage();
    await search('example.com');
    expect(page.find('.dc-name').exists()).toBe(false);
    await search('www.example.com');
    expect(page.find('.dc-name').text()).toBe('www.example.com');
  });

  it('shows the records of each type in the same order on both sides, and the types without any on one line', async () => {
    const { search, part, text } = openPage(({ google, type }) => google ? reply(type, [...records[type] ?? []].reverse()) : undefined);
    await search('example.com');
    for (const side of ['Cloudflare', 'Google']) {
      expect(part(`A-${side}`).findAll('bdi').map(record => record.text())).toEqual(['192.0.2.1', '192.0.2.2']);
      expect(part(`MX-${side}`).findAll('bdi').map(record => record.text())).toEqual(['5 mx1.example.com.', '20 mx2.example.com.']);
    }
    expect(part('CNAME-Google').exists()).toBe(false);
    expect(text('none')).toBe('CNAMECAASRVnoRecord');
    expect(text('verdict')).toBe('agree');
  });

  it('shows long texts once when both resolvers have the same', async () => {
    const { page, search, part } = openPage();
    await search('example.com');
    expect(part('TXT-Google').exists()).toBe(false);
    expect(part('TXT-both').findAll('bdi').map(record => record.text())).toEqual(['"v=spf1 -all"']);
    expect(page.text()).not.toContain('ui.dns.about');
  });

  it('names the types whose answers differ, and says that the location counts', async () => {
    const { page, search, text } = openPage(({ google, type }) => google && type === 'TXT' ? reply(type) : undefined);
    await search('example.com');
    expect(page.text()).toContain('ui.dns.about');
    expect(text('verdict')).toBe('TXTdiffer');
    expect(text('TXT-Google')).toBe('noRecord');
  });

  it('says once that a resolver is blocked', async () => {
    const { page, search, part, text } = openPage(({ google }) => google ? null : undefined);
    await search('example.com');
    expect(text('verdict')).toBe('oneAnswered');
    expect(page.text().match(/ui\.dns\.noAnswer/g)).toHaveLength(1);
    expect(part('A-Google').exists()).toBe(false);
    expect(text('none')).toBe('CNAMECAASRVnoRecord');
  });

  it('says once per resolver that a name does not exist', async () => {
    const { page, search, part } = openPage(() => ({ Status: 3 }));
    await search('example.com');
    expect(page.text().match(/ui\.dns\.noName/g)).toHaveLength(2);
    expect(part('none').exists()).toBe(false);
  });

  it('counts an alias as a CNAME record and not as one of every other type', async () => {
    const { search, part, text } = openPage(({ type }) => ({ Status: 0, Answer: [...reply('CNAME', ['cdn.example.net.']).Answer!, ...(type === 'A' ? reply('A', ['192.0.2.7']).Answer! : [])] }));
    await search('www.example.com');
    expect(part('CNAME-Google').find('bdi').text()).toBe('cdn.example.net.');
    expect(part('A-Google').findAll('bdi').map(record => record.text())).toEqual(['192.0.2.7']);
    expect(text('none')).toBe('AAAAMXTXTNSCAASRVnoRecord');
  });

  it('shows nothing of the search before, even when its answer comes last', async () => {
    let late = () => {};
    const { page, search, part } = openPage(({ name, type }) => name === 'old.example' && type === 'A' ? new Promise(resolve => late = () => resolve(reply('A', ['192.0.2.99']))) : undefined);
    await search('old.example');
    await search('new.example');
    late();
    await flushPromises();
    expect(part('A-Google').text()).toContain('192.0.2.1');
    expect(page.text()).not.toContain('192.0.2.99');
  });

  it('shows WHOIS and that it is comparing while a resolver is slow, without the records of the search before', async () => {
    const { page, search, part, text } = openPage(({ name, type }) => name === 'slow.example' && type === 'SRV' ? new Promise(() => {}) : undefined);
    await search('example.com');
    await search('slow.example');
    expect(page.text()).toContain('EXAMPLE.COM');
    expect(text('verdict')).toBe('comparing');
    expect(part('A-Cloudflare').exists()).toBe(false);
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
