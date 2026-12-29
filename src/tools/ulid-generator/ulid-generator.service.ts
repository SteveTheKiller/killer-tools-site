import { monotonicFactory } from 'ulid';

// Made together, they sort in the order they were made, even within one millisecond.
export function generateUlids(count: number): string[] {
  const next = monotonicFactory();
  return Array.from({ length: count }, () => next());
}
