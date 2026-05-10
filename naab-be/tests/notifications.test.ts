import { describe, expect, test } from 'vitest';
import { uniqueNotificationUserIds } from '../convex/model/notifications';

describe('uniqueNotificationUserIds', () => {
  test('keeps order while removing duplicate recipients', () => {
    const userIds = [
      'user_1',
      'user_2',
      'user_1',
      'user_3',
      'user_2'
    ] as any;

    expect(uniqueNotificationUserIds(userIds)).toEqual([
      'user_1',
      'user_2',
      'user_3'
    ]);
  });
});
