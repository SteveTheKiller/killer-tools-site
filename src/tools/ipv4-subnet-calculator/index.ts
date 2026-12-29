import { RouterOutlined } from '@vicons/material';
import { translate } from '@/plugins/i18n.plugin';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: translate('tools.ipv4-subnet-calculator.title'),
  path: '/ipv4-subnet-calculator',
  description: translate('tools.ipv4-subnet-calculator.description'),
  keywords: ['ipv4', 'subnet', 'calculator', 'mask', 'network', 'cidr', 'netmask', 'bitmask', 'broadcast', 'address', 'converter', 'decimal', 'hexadecimal', 'binary', 'ipv6'],
  redirectFrom: ['/ipv4-address-converter'],
  component: () => import('./ipv4-subnet-calculator.vue'),
  fullscreen: true,
  icon: RouterOutlined,
});
