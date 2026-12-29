import type { Tool } from './tools.types';
import { isAfter, subWeeks } from 'date-fns';

// The marks come from the dates alone, and both end by themselves after two weeks.
// createdAt is the day a tool came, updatedAt the day of a big update. Both are set by hand.
export function defineTool(tool: Omit<Tool, 'isNew' | 'isUpdated'>): Tool {
  const isRecent = (date?: Date) => !!date && isAfter(date, subWeeks(new Date(), 2));
  const isNew = isRecent(tool.createdAt);

  return {
    ...tool,
    isNew,
    isUpdated: !isNew && isRecent(tool.updatedAt),
  };
}

// What stands on top of the front page: the new tools, then the updated ones.
export function markedTools<T extends Pick<Tool, 'isNew' | 'isUpdated'>>(tools: T[]): T[] {
  return [...tools.filter(({ isNew }) => isNew), ...tools.filter(({ isUpdated }) => isUpdated)];
}
