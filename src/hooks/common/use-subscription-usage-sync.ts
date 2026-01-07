import { useEffect } from 'react';

import { subscriptions } from '@/api/subscriptions';
import { useSubscriptionUsageStore } from '@/stores/subscription-usage';

/**
 * Hook that syncs subscription usage data from the API to the Zustand store.
 * This should be used in the app layout to keep the store updated.
 */
export function useSubscriptionUsageSync() {
  const setUsage = useSubscriptionUsageStore((state) => state.setUsage);
  const setLoading = useSubscriptionUsageStore((state) => state.setLoading);

  const { data, isLoading, error } = subscriptions.useSubscriptionUsage();

  useEffect(() => {
    setLoading(isLoading);
  }, [isLoading, setLoading]);

  useEffect(() => {
    if (data) {
      setUsage(data);
    }
  }, [data, setUsage]);

  useEffect(() => {
    if (error) {
      // If there's an error fetching usage, clear the store
      // This will allow actions (server will still enforce limits)
      setUsage(null);
    }
  }, [error, setUsage]);

  return { isLoading, error };
}
