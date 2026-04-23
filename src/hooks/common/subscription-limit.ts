import { useMemo } from 'react';
import type { LimitType, SubscriptionUsageResponse } from '@/lib/convex/api';
import { api as convexApi } from '@/lib/convex/api';
import { useQuery } from 'convex/react';
import { useTranslation } from 'react-i18next';
import { usePermissions } from '@/hooks/common/permissions';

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
  usage: SubscriptionUsageResponse | undefined,
  translate: (key: string, values?: Record<string, number>) => string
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
      : translate(translationKey, {
          used: detail.used,
          limit: detail.limit
        })
  };
}

export function useSubscriptionLimit(type: LimitType): LimitCheckResult {
  const { t, i18n } = useTranslation();
  const { isPermissionsReady } = usePermissions();
  const usage = useQuery(
    convexApi.subscriptions.getUsage,
    isPermissionsReady ? {} : 'skip'
  );
  const currentLanguage = i18n.resolvedLanguage ?? i18n.language;

  return useMemo(
    () => computeLimitCheck(type, usage, t),
    [currentLanguage, t, type, usage]
  );
}
