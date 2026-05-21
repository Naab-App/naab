import { describe, expect, test } from 'vitest';
import type { Id } from '../convex/_generated/dataModel';
import { uniqueNotificationUserIds } from '../convex/model/notifications';

describe('uniqueNotificationUserIds', () => {
  test('keeps order while removing duplicate recipients', () => {
    expect(
      uniqueNotificationUserIds(
        ['user_1', 'user_2', 'user_1', 'user_3', 'user_2'] as Id<'users'>[]
      )
    ).toEqual(['user_1', 'user_2', 'user_3']);
  });
});
