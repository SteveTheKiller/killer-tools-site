import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Domain Lookup',
  path: '/domain-lookup',
  description: 'WHOIS registration details, email DNS checks (MX, SPF, DKIM, DMARC), and DNS records compared between Cloudflare and Google.',
  keywords: ['propagation', 'resolver', 'ttl', 'record', 'cname', 'txt', 'whois', 'domain', 'registrar', 'registration', 'expiry', 'nameserver', 'dns', 'lookup', 'email', 'mx', 'spf', 'dkim', 'dmarc', 'mail', 'spoofing', 'deliverability'],
  redirectFrom: ['/whois-checker', '/email-dns-checker'],
  component: () => import('./domain-lookup.vue'),
  icon: 'globe-search',
  searchExample: 'example.com',
  fullscreen: true,
  createdAt: new Date('2026-04-09'),
  updatedAt: new Date('2026-12-29'),
});
