import { useMemo } from 'react';

import type { LimitType } from '@/api/subscriptions/types';
import {
  type LimitCheckResult,
  useSubscriptionUsageStore
} from '@/stores/subscription-usage';

export type { LimitCheckResult };

export function useSubscriptionLimit(type: LimitType): LimitCheckResult {
  const canCreate = useSubscriptionUsageStore((state) => state.canCreate);
  const usage = useSubscriptionUsageStore((state) => state.usage);
  const plan = useSubscriptionUsageStore((state) => state.plan);

  return useMemo(() => canCreate(type), [canCreate, type, usage, plan]);
}
