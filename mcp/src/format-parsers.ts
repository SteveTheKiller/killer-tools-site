import type { McpServer } from '@modelcontextprotocol/server';
import cronstrue from 'cronstrue';
import { z } from 'zod';
import { parseColor } from '../../src/tools/color-converter/color-converter.service';
import { readCronSchedule } from '../../src/utils/cronSchedule';

function result(value: unknown) {
  return { content: [{ type: 'text' as const, text: JSON.stringify(value) }] };
}

export function registerFormatParsers(server: McpServer) {
  server.registerTool('convert_color', {
    annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
    description: 'Convert a color into the formats shown by KillerTools Color Converter.',
    inputSchema: { color: z.string().trim().min(1).max(128) },
  }, async ({ color }) => {
    const parsed = parseColor(color);
    if (!parsed.isValid()) {
      return { content: [{ type: 'text' as const, text: 'Invalid color' }], isError: true };
    }
    return result({
      hex: parsed.toHex(),
      rgb: parsed.toRgbString(),
      hsl: parsed.toHslString(),
      hwb: parsed.toHwbString(),
      lch: parsed.toLchString(),
      cmyk: parsed.toCmykString(),
      name: parsed.toName({ closest: true }) ?? 'Unknown',
    });
  });

  server.registerTool('describe_cron', {
    annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
    description: 'Validate and describe a cron expression using KillerTools Crontab Generator.',
    inputSchema: {
      expression: z.string().trim().min(1).max(128),
      use24HourTimeFormat: z.boolean().default(true),
      dayOfWeekStartIndexZero: z.boolean().default(true),
    },
  }, async ({ expression, use24HourTimeFormat, dayOfWeekStartIndexZero }) => {
    let schedule: string;
    try {
      schedule = readCronSchedule(expression, dayOfWeekStartIndexZero);
    }
    catch (error) {
      return { content: [{ type: 'text' as const, text: (error as Error).message }], isError: true };
    }
    try {
      return result({ description: cronstrue.toString(schedule, {
        verbose: true,
        dayOfWeekStartIndexZero,
        use24HourTimeFormat,
        throwExceptionOnParseError: true,
      }) });
    }
    catch {
      return { content: [{ type: 'text' as const, text: 'Invalid cron expression.' }], isError: true };
    }
  });
}
