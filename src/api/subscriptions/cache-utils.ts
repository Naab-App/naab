import type { QueryClient } from '@tanstack/react-query';
import { auth } from '../auth/index';
import { subscriptionsKeys } from './keys';
import type { ListSubscriptionsResponse } from './types';

export interface SubscriptionOptimisticContext {
  previousLists: [readonly unknown[], ListSubscriptionsResponse | undefined][];
}

export async function onMutateSubscriptionAction(
  queryClient: QueryClient
): Promise<SubscriptionOptimisticContext> {
  await queryClient.cancelQueries({
    queryKey: subscriptionsKeys.lists(),
    exact: false
  });

  const previousLists = queryClient.getQueriesData<ListSubscriptionsResponse>({
    queryKey: subscriptionsKeys.lists()
  });

  return { previousLists };
}

export function onErrorSubscription(
  queryClient: QueryClient,
  context: SubscriptionOptimisticContext | undefined
): void {
  if (!context) {
    return;
  }

  for (const [queryKey, previousList] of context.previousLists) {
    queryClient.setQueryData(queryKey, previousList);
  }
}

export function onSettledSubscription(queryClient: QueryClient): void {
  queryClient.invalidateQueries({ queryKey: subscriptionsKeys.all });
  queryClient.invalidateQueries({ queryKey: auth.keys.getSession });
}
