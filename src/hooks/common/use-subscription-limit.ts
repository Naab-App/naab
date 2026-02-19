import { useMemo } from 'react';
import { api } from '@/api';
import type {
  LimitType,
  SubscriptionUsageResponse
} from '@/api/subscriptions/types';
import { PERMISSIONS } from '@/constants/core/permissions';
import { i18n } from '@/integrations/i18n/config';
import { usePermissions } from '@/hooks/common/use-permissions';

export interface LimitCheckResult {
  allowed: boolean;
  used: number;
  limit: number;
  remaining: number;
  unlimited: boolean;
  message: string | null;
}

const FAIL_OPEN_RESULT: LimitCheckResult = {
  allowed: true,
  used: 0,
  limit: 0,
  remaining: 0,
  unlimited: false,
  message: null
};

type UsageKey = keyof SubscriptionUsageResponse;

const LIMIT_TYPE_TO_USAGE_KEY: Partial<Record<LimitType, UsageKey>> = {
  branches: 'branches',
  dentists: 'dentists',
  patients: 'patients',
  visits: 'visits',
  teamMembers: 'teamMembers'
};

const LIMIT_TYPE_TO_TRANSLATION_KEY: Record<LimitType, string> = {
  branches: 'subscriptionLimits.branches',
  dentists: 'subscriptionLimits.dentists',
  patients: 'subscriptionLimits.patients',
  visits: 'subscriptionLimits.visits',
  teamMembers: 'subscriptionLimits.teamMembers',
  storage: 'subscriptionLimits.storage'
};

function computeLimitCheck(
  type: LimitType,
  usage: SubscriptionUsageResponse | undefined
): LimitCheckResult {
  const usageKey = LIMIT_TYPE_TO_USAGE_KEY[type];

  if (!usageKey) {
    return FAIL_OPEN_RESULT;
  }

  if (!usage) {
    return FAIL_OPEN_RESULT;
  }

  const detail = usage[usageKey];
  if (!detail) {
    return FAIL_OPEN_RESULT;
  }

  if (detail.unlimited) {
    return {
      allowed: true,
      used: detail.used,
      limit: detail.limit,
      remaining: detail.remaining,
      unlimited: true,
      message: null
    };
  }

  const allowed = detail.remaining > 0;
  const translationKey = LIMIT_TYPE_TO_TRANSLATION_KEY[
    type
  ] as 'subscriptionLimits.branches';

  return {
    allowed,
    used: detail.used,
    limit: detail.limit,
    remaining: detail.remaining,
    unlimited: false,
    message: allowed
      ? null
      : i18n.t(translationKey, {
          used: detail.used,
          limit: detail.limit
        })
  };
}

export function useSubscriptionLimit(type: LimitType): LimitCheckResult {
  const { hasPermission, isPermissionsReady } = usePermissions();
  const canReadSubscriptionUsage = hasPermission(PERMISSIONS.SUBSCRIPTION_READ);
  const { data: usage } = api.subscriptions.hooks.useSubscriptionUsage({
    enabled: isPermissionsReady && canReadSubscriptionUsage
  });

  return useMemo(
    () => computeLimitCheck(type, canReadSubscriptionUsage ? usage : undefined),
    [type, usage, canReadSubscriptionUsage]
  );
}
