import type { QueryClient } from '@tanstack/react-query';
import { keys } from './keys';
import type { MyPermissionsResponse } from './types';

export function optimisticallyUpdateMyCommissionRate(
  queryClient: QueryClient,
  organizationId: string | null,
  userId: string | null,
  newCommissionRate: number
): MyPermissionsResponse | undefined {
  if (!organizationId || !userId) return undefined;

  const queryKey = keys.my({ organizationId, userId });
  const previous = queryClient.getQueryData<MyPermissionsResponse>(queryKey);

  if (previous) {
    queryClient.setQueryData<MyPermissionsResponse>(queryKey, {
      ...previous,
      commissionRate: newCommissionRate
    });
  }

  return previous;
}

export function restoreMyPermissions(
  queryClient: QueryClient,
  organizationId: string | null,
  userId: string | null,
  previous: MyPermissionsResponse | undefined
): void {
  if (!organizationId || !userId || !previous) return;

  queryClient.setQueryData(keys.my({ organizationId, userId }), previous);
}

export function invalidateMyPermissions(
  queryClient: QueryClient,
  organizationId?: string | null,
  userId?: string | null
): void {
  if (organizationId && userId) {
    queryClient.invalidateQueries({
      queryKey: keys.my({ organizationId, userId })
    });
  } else {
    queryClient.invalidateQueries({ queryKey: keys.all });
  }
}
