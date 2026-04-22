import type { QueryClient } from '@/lib/react-query-compat';
import { auth } from '../auth/index';
import { subscriptionsKeys } from './keys';

export interface SubscriptionOptimisticContext {
  previousQueries: [readonly unknown[], unknown][];
}

export async function onMutateSubscriptionAction(
  queryClient: QueryClient
): Promise<SubscriptionOptimisticContext> {
  await queryClient.cancelQueries({
    queryKey: subscriptionsKeys.all,
    exact: false
  });

  const previousQueries = queryClient.getQueriesData({
    queryKey: subscriptionsKeys.all
  });

  return { previousQueries };
}

export function onErrorSubscription(
  queryClient: QueryClient,
  context: SubscriptionOptimisticContext | undefined
): void {
  if (!context) {
    return;
  }

  for (const [queryKey, previousValue] of context.previousQueries) {
    queryClient.setQueryData(queryKey, previousValue);
  }
}

export function onSettledSubscription(queryClient: QueryClient): void {
  queryClient.invalidateQueries({ queryKey: subscriptionsKeys.all });
  queryClient.invalidateQueries({ queryKey: auth.keys.getSession });
}
