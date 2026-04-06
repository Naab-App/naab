import { describe, expect, test } from 'bun:test';

import {
  PERSISTED_QUERY_CACHE_STORAGE_KEY,
  PERSISTED_QUERY_MAX_AGE_MS,
  shouldPersistQueryKey
} from './persistence';

describe('tanstack query persistence', () => {
  test('keeps the persisted cache lifetime at one day', () => {
    expect(PERSISTED_QUERY_MAX_AGE_MS).toBe(1000 * 60 * 60 * 24);
  });

  test('uses the expected local storage key', () => {
    expect(PERSISTED_QUERY_CACHE_STORAGE_KEY).toBe('dms-query-cache-v2');
  });

  test('does not persist auth or permissions query keys', () => {
    expect(shouldPersistQueryKey(['auth', 'session'])).toBe(false);
    expect(shouldPersistQueryKey(['permissions', 'my'])).toBe(false);
  });

  test('persists non-sensitive query keys', () => {
    expect(shouldPersistQueryKey(['visits', 'list'])).toBe(true);
    expect(shouldPersistQueryKey(['branches', 'list'])).toBe(true);
    expect(shouldPersistQueryKey(['notifications', 'list'])).toBe(true);
  });
});
