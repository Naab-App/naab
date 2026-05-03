import type { CurrentUserResponse } from '@/lib/convex/data/auth/types';
import { QueryClient } from '@tanstack/react-query';
import { describe, expect, test } from 'bun:test';
import {
  applyCurrentUserNameCachePatch,
  currentUserQueryKey,
  optimisticallyUpdateCurrentUserName,
  restoreCurrentUserNameCache
} from './edit-name-dialog-cache';

function createCurrentUser(name: string): NonNullable<CurrentUserResponse> {
  return {
    _creationTime: 1,
    _id: 'user-1',
    email: 'owner@example.com',
    name
  } as unknown as NonNullable<CurrentUserResponse>;
}

describe('edit name dialog cache helpers', () => {
  test('patches the cached current user name without dropping existing fields', () => {
    const currentUser = createCurrentUser('Old Name');

    expect(applyCurrentUserNameCachePatch(currentUser, 'New Name')).toEqual({
      ...currentUser,
      name: 'New Name'
    });
  });

  test('updates and restores the current user query cache', () => {
    const queryClient = new QueryClient();
    const currentUser = createCurrentUser('Old Name');

    queryClient.setQueryData(currentUserQueryKey, currentUser);

    const previousCurrentUser = optimisticallyUpdateCurrentUserName(
      queryClient,
      'New Name'
    );

    expect(previousCurrentUser).toEqual(currentUser);
    expect(
      queryClient.getQueryData<CurrentUserResponse>(currentUserQueryKey)?.name
    ).toBe('New Name');

    restoreCurrentUserNameCache(queryClient, previousCurrentUser);

    const restoredCurrentUser =
      queryClient.getQueryData<CurrentUserResponse>(currentUserQueryKey);

    expect(restoredCurrentUser).toEqual(currentUser);
  });
});
