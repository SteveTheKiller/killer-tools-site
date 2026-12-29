import { FileText } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'TOML converter',
  path: '/toml-converter',
  description: 'Convert TOML to JSON or YAML.',
  keywords: ['toml', 'json', 'yaml', 'convert', 'converter'],
  redirectFrom: ['/toml-to-json', '/toml-to-yaml'],
  component: () => import('./toml-converter.vue'),
  fullscreen: true,
  icon: FileText,
  createdAt: new Date('2026-04-01'),
});
