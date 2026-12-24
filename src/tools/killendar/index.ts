import { Calendar } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'The Killendar',
  path: '/killendar',
  description: 'Encrypted calendar for Windows, Linux, and Android. Month, week, day, agenda, and year views, color categories, iCalendar import and export, and appointments that stay in one file on your own machine. No account, no sync, no telemetry.',
  keywords: ['calendar', 'appointments', 'schedule', 'encrypted', 'sqlcipher', 'ical', 'icalendar', 'ics', 'kcal', 'agenda', 'killendar'],
  component: () => import('./killendar.vue'),
  icon: Calendar,
  isNew: true,
  fullscreen: true,
  createdAt: new Date('2026-07-30'),
});
