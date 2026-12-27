import { Package } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'KillerSetup',
  path: '/setup',
  description: 'One installer for every Killer app on Windows and Linux',
  keywords: ['install', 'installer', 'setup', 'update', 'download', 'windows', 'linux', 'deb', 'rpm', 'appimage', 'command line', 'killersetup'],
  component: () => import('@/pages/Setup.vue'),
  icon: Package,
  isNew: true,
  isPage: true,
  createdAt: new Date('2026-12-27'),
});
