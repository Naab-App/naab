import { useEffect } from 'react';

import { clinics } from '@/api/clinics';
import { subscriptions } from '@/api/subscriptions';

import { useSubscription } from '@/hooks/common/use-subscription';
import { useSubscriptionUsageStore } from '@/stores/subscription-usage';

export function useSubscriptionUsageSync() {
  const setUsage = useSubscriptionUsageStore((state) => state.setUsage);
  const setPlan = useSubscriptionUsageStore((state) => state.setPlan);
  const setLoading = useSubscriptionUsageStore((state) => state.setLoading);

  const { data: activeClinic } = clinics.useGetActiveClinic();
  const organizationId = activeClinic?.id;
  const subscriptionData = useSubscription(organizationId);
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
    if (subscriptionData.plan) {
      setPlan(subscriptionData.plan);
    }
  }, [subscriptionData.plan, setPlan]);

  useEffect(() => {
    if (error) {
      setUsage(null);
    }
  }, [error, setUsage]);

  return { isLoading, error };
}
