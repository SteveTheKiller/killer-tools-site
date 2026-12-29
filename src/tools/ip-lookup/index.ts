import { MapPin } from '@vicons/tabler';
import { translate } from '@/plugins/i18n.plugin';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: translate('tools.ip-lookup.title'),
  path: '/ip-lookup',
  description: translate('tools.ip-lookup.description'),
  keywords: ['ip', 'address', 'lookup', 'whois', 'rdap', 'owner', 'provider', 'isp', 'asn', 'location', 'country', 'city', 'my ip', 'abuse', 'arin', 'ripe', 'ipv4', 'ipv6', 'network'],
  component: () => import('./ip-lookup.vue'),
  icon: MapPin,
  fullscreen: true,
  createdAt: new Date('2026-12-29'),
});
