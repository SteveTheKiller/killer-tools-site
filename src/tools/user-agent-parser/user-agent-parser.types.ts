import type { UAParser } from 'ua-parser-js';

export interface UserAgentResultSection {
  heading: string
  content: {
    label: string
    getValue: (blocks?: UAParser.IResult) => string | undefined
    undefinedFallback?: string
  }[]
}
