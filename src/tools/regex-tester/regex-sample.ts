import RandExp from 'randexp';

export const MAX_PATTERN_LENGTH = 2000;
export const MAX_SAMPLE_LENGTH = 10_000;

// Token types from ret, the parser RandExp uses.
const ROOT = 0;
const GROUP = 1;
const REPETITION = 5;
const REFERENCE = 6;
const SET = 3;
const CHAR = 7;

interface Token {
  type: number
  stack?: Token[]
  options?: Token[][]
  value?: Token | number
  min?: number
  max?: number
  followedBy?: boolean
  notFollowedBy?: boolean
}

function toRandExp(pattern: string) {
  return new RandExp(new RegExp(pattern.replace(/\(\?<[^>]*>/g, '(?:')));
}

// The longest string RandExp could build for these tokens, computed without building it.
function measure(token: Token, openMax: number, groups: { largest: number }): number {
  switch (token.type) {
    case ROOT:
    case GROUP: {
      if (token.followedBy || token.notFollowedBy) {
        return 0;
      }
      const branches = token.options ?? [token.stack ?? []];
      let longest = 0;
      for (const branch of branches) {
        let length = 0;
        for (const child of branch) {
          length += measure(child, openMax, groups);
        }
        longest = Math.max(longest, length);
      }
      if (token.type === GROUP) {
        groups.largest = Math.max(groups.largest, longest);
      }
      return longest;
    }
    case REPETITION: {
      const max = token.max === Infinity ? (token.min ?? 0) + openMax : (token.max ?? 0);
      return max * measure(token.value as Token, openMax, groups);
    }
    case REFERENCE:
      return groups.largest;
    case SET:
    case CHAR:
      return 1;
    default:
      return 0;
  }
}

export function worstCaseSampleLength(pattern: string): number {
  const randexp = toRandExp(pattern);
  const tokens = (randexp as unknown as { tokens: Token }).tokens;
  return measure(tokens, randexp.max, { largest: 0 });
}

// Returns a random string matching the pattern, or '' when the pattern is invalid
// or its sample could grow past MAX_SAMPLE_LENGTH.
export function generateSample(pattern: string): string {
  if (pattern.length > MAX_PATTERN_LENGTH) {
    return '';
  }
  try {
    if (worstCaseSampleLength(pattern) > MAX_SAMPLE_LENGTH) {
      return '';
    }
    return toRandExp(pattern).gen();
  }
  catch {
    return '';
  }
}
