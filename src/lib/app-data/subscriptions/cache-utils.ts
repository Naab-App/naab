import type { QueryClient } from '@/lib/react-query-compat';
import { auth } from '../auth/index';
import { subscriptionsKeys } from './keys';

export function onSettledSubscription(queryClient: QueryClient): void {
  queryClient.invalidateQueries({ queryKey: subscriptionsKeys.all });
  queryClient.invalidateQueries({ queryKey: auth.keys.getSession });
}
