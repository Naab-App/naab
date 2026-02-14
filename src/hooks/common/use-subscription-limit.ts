import { useMemo } from 'react';
import { api } from '@/api';
import type {
  LimitType,
  SubscriptionPlan,
  SubscriptionUsageResponse
} from '@/api/subscriptions/types';
import { i18n } from '@/integrations/i18n/config';
import { PERMISSIONS } from '@/constants/core/permissions';
import {
  type LimitType as ConstantLimitType,
  getLimitForType,
  isUnlimited
} from '@/constants/subscription-limits';
import { usePermissions } from '@/hooks/common/use-permissions';

export interface LimitCheckResult {
  allowed: boolean;
  used: number;
  limit: number;
  remaining: number;
  unlimited: boolean;
  message: string | null;
}

const LIMIT_TYPE_TO_USAGE_KEY: Record<
  LimitType,
  keyof SubscriptionUsageResponse
> = {
  branches: 'branches',
  dentists: 'dentists',
  patients: 'patients',
  visits: 'visitsThisMonth',
  teamMembers: 'teamMembers',
  storage: 'storageMb'
};

const LIMIT_TYPE_TO_TRANSLATION_KEY: Record<LimitType, string> = {
  branches: 'subscriptionLimits.branches',
  dentists: 'subscriptionLimits.dentists',
  patients: 'subscriptionLimits.patients',
  visits: 'subscriptionLimits.visits',
  teamMembers: 'subscriptionLimits.teamMembers',
  storage: 'subscriptionLimits.storage'
};

const DEFAULT_PLAN: SubscriptionPlan = 'starter';

function computeLimitCheck(
  type: LimitType,
  usage: SubscriptionUsageResponse | undefined,
  plan: SubscriptionPlan | null
): LimitCheckResult {
  const effectivePlan = plan ?? DEFAULT_PLAN;
  const tierLimit = getLimitForType(effectivePlan, type as ConstantLimitType);
  const tierUnlimited = isUnlimited(tierLimit);

  if (tierUnlimited) {
    const detail = usage?.[LIMIT_TYPE_TO_USAGE_KEY[type]];

    return {
      allowed: true,
      used: detail?.used ?? 0,
      limit: -1,
      remaining: -1,
      unlimited: true,
      message: null
    };
  }

  if (usage) {
    const key = LIMIT_TYPE_TO_USAGE_KEY[type];
    const detail = usage[key];

    if (detail) {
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
  }

  return {
    allowed: true,
    used: 0,
    limit: tierLimit,
    remaining: tierLimit,
    unlimited: false,
    message: null
  };
}

export function useSubscriptionLimit(type: LimitType): LimitCheckResult {
  const { hasPermission, isPermissionsReady } = usePermissions();
  const canReadSubscriptionUsage = hasPermission(PERMISSIONS.SUBSCRIPTION_READ);
  const { data: usage } = api.subscriptions.hooks.useSubscriptionUsage({
    enabled: isPermissionsReady && canReadSubscriptionUsage
  });
  const { data: activeClinic } = api.clinics.hooks.useGetActiveClinic();
  const { data: subscriptionList } =
    api.subscriptions.hooks.useListSubscriptions(activeClinic?.id);

  const plan = useMemo(() => {
    const subscription = (
      subscriptionList as { plan?: string }[] | undefined
    )?.[0];

    return subscription?.plan
      ? (subscription.plan.toLowerCase() as SubscriptionPlan)
      : null;
  }, [subscriptionList]);

  return useMemo(
    () =>
      computeLimitCheck(
        type,
        canReadSubscriptionUsage ? usage : undefined,
        plan
      ),
    [type, usage, plan, canReadSubscriptionUsage]
  );
}
