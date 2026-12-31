import { subDays } from 'date-fns';
import { describe, expect, it } from 'vitest';
import { defineTool, markedTools } from './tool';

const base = { name: 'A', path: '/a', description: '', keywords: [], component: async () => ({}), icon: 'bug' as const };
const daysAgo = (days: number) => subDays(new Date(), days);

describe('defineTool', () => {
  it.each([
    ['a tool without dates', {}, false, false],
    ['a tool from last week', { createdAt: daysAgo(7) }, true, false],
    ['a tool from three weeks ago', { createdAt: daysAgo(21) }, false, false],
    ['an old tool updated last week', { createdAt: daysAgo(300), updatedAt: daysAgo(7) }, false, true],
    ['an old tool updated three weeks ago', { createdAt: daysAgo(300), updatedAt: daysAgo(21) }, false, false],
    ['a new tool updated since', { createdAt: daysAgo(7), updatedAt: daysAgo(1) }, true, false],
  ])('marks %s', (_, dates, isNew, isUpdated) => {
    expect(defineTool({ ...base, ...dates })).toMatchObject({ isNew, isUpdated });
  });

  it('takes no mark set by hand', () => {
    // @ts-expect-error the marks come from the dates
    expect(defineTool({ ...base, isNew: true, isUpdated: true })).toMatchObject({ isNew: false, isUpdated: false });
  });
});

describe('markedTools', () => {
  it('puts the new ones before the updated ones and leaves out the rest', () => {
    const updated = defineTool({ ...base, path: '/updated', updatedAt: daysAgo(1) });
    const plain = defineTool({ ...base, path: '/plain' });
    const fresh = defineTool({ ...base, path: '/new', createdAt: daysAgo(1) });
    expect(markedTools([updated, plain, fresh]).map(({ path }) => path)).toEqual(['/new', '/updated']);
  });
});
