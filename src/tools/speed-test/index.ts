import { Gauge } from '@vicons/tabler';
import { translate } from '@/plugins/i18n.plugin';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: translate('tools.speed-test.title'),
  path: '/speed-test',
  description: translate('tools.speed-test.description'),
  keywords: ['speed', 'test', 'speedtest', 'bandwidth', 'internet', 'download', 'upload', 'latency', 'ping', 'jitter', 'mbps', 'network', 'cloudflare'],
  component: () => import('./speed-test.vue'),
  icon: Gauge,
  fullscreen: true,
  createdAt: new Date('2026-12-29'),
});
