import type { QueryClient } from '@tanstack/react-query';

import { authKeys } from '../auth';
import { subscriptionsKeys } from './keys';
import type { ListSubscriptionsResponse } from './types';

export interface SubscriptionOptimisticContext {
  previousList: ListSubscriptionsResponse | undefined;
}

export async function onMutateSubscriptionAction(
  queryClient: QueryClient
): Promise<SubscriptionOptimisticContext> {
  await queryClient.cancelQueries({ queryKey: subscriptionsKeys.list });

  const previousList = queryClient.getQueryData<ListSubscriptionsResponse>(
    subscriptionsKeys.list
  );

  return { previousList };
}

export function onErrorSubscription(
  queryClient: QueryClient,
  context: SubscriptionOptimisticContext | undefined
): void {
  if (context?.previousList) {
    queryClient.setQueryData(subscriptionsKeys.list, context.previousList);
  }
}

export function onSettledSubscription(queryClient: QueryClient): void {
  queryClient.invalidateQueries({ queryKey: subscriptionsKeys.all });
  queryClient.invalidateQueries({ queryKey: authKeys.getSession });
}
