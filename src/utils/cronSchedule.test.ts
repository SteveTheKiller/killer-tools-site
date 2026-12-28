import { mount } from '@vue/test-utils';
import cronstrue from 'cronstrue';
import { createPinia } from 'pinia';
import { describe, expect, it, vi } from 'vitest';
import { createI18n } from 'vue-i18n';
import CrontabGenerator from '@/tools/crontab-generator/crontab-generator.vue';
import { readCronSchedule } from './cronSchedule';

vi.mock('@/stores/style.store', () => ({ useStyleStore: () => ({ isSmallScreen: false }) }));

function say(expression: string, dayOfWeekStartIndexZero = true) {
  return cronstrue.toString(readCronSchedule(expression, dayOfWeekStartIndexZero), { verbose: true, dayOfWeekStartIndexZero, throwExceptionOnParseError: true });
}

// The same cases as the KillerTools engine's own checks.
describe('cron schedules', () => {
  it.each([
    ['99 99 * * *', 'minute'],
    ['60 * * * *', 'minute'],
    ['0 24 * * *', 'hour'],
    ['0 0 0 * *', 'day of the month'],
    ['0 0 32 * *', 'day of the month'],
    ['0 0 * 0 *', 'month'],
    ['0 0 * 13 *', 'month'],
    ['0 0 * * 8', 'day of the week'],
    ['5,60 * * * *', 'minute'],
    ['0 8-25 * * *', 'hour'],
    ['*/0 * * * *', 'minute'],
    ['*/90 * * * *', 'minute'],
    ['0 1/99 * * *', 'hour'],
    ['0 0 1,,2 * *', 'day of the month'],
    ['0 0 * JAM *', 'month'],
    ['60 0 0 * * *', 'second'],
    ['0 0 0 1 1 * 1800', 'year'],
    ['0 0 * * MON#6', 'day of the week'],
    ['0 0 40W * *', 'day of the month'],
    ['-1 * * * *', 'minute'],
  ])('refuses %s and names the %s', (expression, field) => {
    expect(() => readCronSchedule(expression)).toThrow(`The ${field} field can't be`);
  });

  it.each([
    '0 0 1 1 0',
    '59 23 31 12 7',
    '0,15,59 * * * *',
    '0 0-23/2 * * *',
    '*/59 * * * *',
    '0 9 * JAN-DEC MON-FRI',
    '0 9 * jan sun',
    '0 0 L * *',
    '0 0 LW * *',
    '0 0 15W * *',
    '0 0 L-3 * ?',
    '0 0 ? * MON#2',
    '0 0 ? * 5L',
    '30 0 9 * * 1-5',
    '0 0 18 ? * SUN',
    '0 0 12 1 1 ? 2027',
    '0 0 12 * * ? 2026-2030',
  ])('describes %s', (expression) => {
    expect(say(expression)).not.toBe('');
  });

  it.each([
    ['@hourly', '0 * * * *'],
    ['@daily', '0 0 * * *'],
    ['@midnight', '0 0 * * *'],
    ['@monthly', '0 0 1 * *'],
    ['@yearly', '0 0 1 1 *'],
    ['@annually', '0 0 1 1 *'],
    [' @Daily ', '0 0 * * *'],
  ])('reads %s as %s', (name, schedule) => {
    expect(readCronSchedule(name)).toBe(schedule);
  });

  it('counts the week from either Sunday', () => {
    expect(say('0 0 * * 7')).toContain('Sunday');
    expect(say('0 0 * * 7', false)).toContain('Saturday');
    expect(say('@weekly')).toContain('Sunday');
    expect(say('@weekly', false)).toContain('Sunday');
    expect(() => readCronSchedule('0 0 * * 0', false)).toThrow('It takes 1 to 7');
  });

  it('works on the page, with the names it lists itself', () => {
    const page = mount(CrontabGenerator, { shallow: true, global: { plugins: [createPinia(), createI18n({ legacy: false, locale: 'en', missingWarn: false, fallbackWarn: false })] } });
    const state = page.vm as unknown as { cron: string, cronString: string, cronValidationRules: { validator: (value: string) => boolean }[] };
    const valid = (value: string) => state.cronValidationRules[0].validator(value);
    state.cron = '@daily';
    expect(state.cronString).toBe('At 00:00, every day');
    state.cron = '0 0 * * 7';
    expect(state.cronString).toBe('At 00:00, only on Sunday');
    state.cron = '*/99 * * * *';
    expect(state.cronString).toBe(' ');
    expect(['@hourly', '@weekly', '40 * * * *'].map(valid)).toEqual([true, true, true]);
    expect(['*/99 * * * *', '@reboot', ''].map(valid)).toEqual([false, false, false]);
  });

  it('refuses what is no schedule', () => {
    expect(() => readCronSchedule('@reboot')).toThrow('Unknown schedule name');
    expect(() => readCronSchedule('* * *')).toThrow('five fields');
    expect(() => readCronSchedule(' ')).toThrow('Invalid');
  });
});
