import { describe, expect, test } from 'bun:test';
import { resolveSavedFilterTabContext } from '@/hooks/common/table-page-query';

describe('resolveSavedFilterTabContext', () => {
  test('returns the saved top-level tab from saved filter context', () => {
    expect(resolveSavedFilterTabContext({ tabFilter: 'idle' })).toBe('idle');
  });

  test('ignores saved filter context without a tab filter', () => {
    expect(resolveSavedFilterTabContext({ other: 'value' })).toBeUndefined();
    expect(resolveSavedFilterTabContext(undefined)).toBeUndefined();
  });
});
