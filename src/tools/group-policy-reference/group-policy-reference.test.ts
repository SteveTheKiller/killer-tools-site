import { describe, expect, it } from 'vitest';
import { policyCategories } from './group-policy-reference.constants';

describe('group policy reference', () => {
  // With 1, the first makes every user an administrator and the second turns Defender's scanning off.
  it.each(['AlwaysInstallElevated', 'DisableRealtimeMonitoring'])('recommends 0 for %s', (value) => {
    const policies = policyCategories.flatMap(({ policies }) => policies).filter(({ registry }) => registry?.endsWith(`\\${value}`));
    expect(policies.map(({ recommendedValue }) => recommendedValue)).toEqual(['0']);
  });
});
