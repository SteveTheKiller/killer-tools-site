import { Camera } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'KillerShot',
  path: '/killer-shot',
  description: 'Encrypted screenshot album and virtual camera. Capture a region, a window, or every monitor with Print Screen, mark it up and redact it, and find it again by the text inside the picture. Show your screen, webcam, pictures, and text in video calls as a webcam, or record to MP4 or GIF.',
  keywords: ['screenshot', 'screen capture', 'snipping tool', 'print screen', 'screen recorder', 'ocr', 'redact', 'annotate', 'encrypted', 'virtual camera', 'webcam', 'scenes', 'killershot'],
  component: () => import('./killer-shot.vue'),
  icon: Camera,
  isNew: true,
  fullscreen: true,
  noHeader: true,
  createdAt: new Date('2026-10-27'),
});
