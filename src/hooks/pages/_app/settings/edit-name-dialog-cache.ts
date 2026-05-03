import { queries as authQueries } from '@/lib/convex/data/auth/queries';
import type { CurrentUserResponse } from '@/lib/convex/data/auth/types';
import type { QueryClient } from '@tanstack/react-query';

export const currentUserQueryKey = authQueries.currentUser().queryKey;

export function applyCurrentUserNameCachePatch(
  currentUser: CurrentUserResponse | undefined,
  name: string
): CurrentUserResponse | undefined {
  if (!currentUser) {
    return currentUser;
  }

  return {
    ...currentUser,
    name
  };
}

export function optimisticallyUpdateCurrentUserName(
  queryClient: QueryClient,
  name: string
): CurrentUserResponse | undefined {
  const previousCurrentUser =
    queryClient.getQueryData<CurrentUserResponse>(currentUserQueryKey);

  queryClient.setQueryData<CurrentUserResponse>(
    currentUserQueryKey,
    (currentUser) => applyCurrentUserNameCachePatch(currentUser, name)
  );

  return previousCurrentUser;
}

export function restoreCurrentUserNameCache(
  queryClient: QueryClient,
  currentUser: CurrentUserResponse | undefined
) {
  queryClient.setQueryData<CurrentUserResponse>(
    currentUserQueryKey,
    currentUser
  );
}
