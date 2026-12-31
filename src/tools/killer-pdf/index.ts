import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'KillerPDF',
  path: '/killer-pdf',
  description: 'Open-source PDF editor for Windows, Linux, and Android. View, annotate, merge, split, flatten, open password-protected PDFs, edit text, draw, highlight, sign, and print.',
  keywords: ['pdf', 'editor', 'merge', 'split', 'annotate', 'signature', 'sign', 'print', 'flatten', 'password', 'portable', 'killerpdf'],
  component: () => import('./killer-pdf.vue'),
  fullscreen: true,
  createdAt: new Date('2026-04-11'),
});
