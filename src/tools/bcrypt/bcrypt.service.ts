// bcrypt reads this many bytes of a value. Anything after them isn't checked.
export const bcryptMaxBytes = 72;

/** The length in bytes of a value that is longer than bcrypt reads. */
export function getUnreadLength(value: string): number | undefined {
  const bytes = new TextEncoder().encode(value).length;
  return bytes > bcryptMaxBytes ? bytes : undefined;
}
