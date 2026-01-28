import type {
  LimitType,
  SubscriptionPlan,
  SubscriptionUsageResponse,
  UsageDetail
} from '@/api/subscriptions/types';
import { i18n } from '@/integrations/i18n';
import { create } from 'zustand';

import {
  type LimitType as ConstantLimitType,
  getLimitForType,
  isUnlimited
} from '@/constants/subscription-limits';

export interface LimitCheckResult {
  allowed: boolean;
  used: number;
  limit: number;
  remaining: number;
  unlimited: boolean;
  message: string | null;
}

interface SubscriptionUsageState {
  usage: SubscriptionUsageResponse | null;
  plan: SubscriptionPlan | null;
  isLoading: boolean;
  setUsage: (usage: SubscriptionUsageResponse | null) => void;
  setPlan: (plan: SubscriptionPlan | null) => void;
  setLoading: (loading: boolean) => void;
  canCreate: (type: LimitType) => LimitCheckResult;
  getUsageDetail: (type: LimitType) => UsageDetail | null;
}

const LIMIT_TYPE_TO_USAGE_KEY: Record<
  LimitType,
  keyof SubscriptionUsageResponse
> = {
  branches: 'branches',
  dentists: 'dentists',
  patients: 'patients',
  appointments: 'appointmentsThisMonth',
  teamMembers: 'teamMembers',
  storage: 'storageMb'
};

const LIMIT_TYPE_TO_TRANSLATION_KEY: Record<LimitType, string> = {
  branches: 'subscriptionLimits.branches',
  dentists: 'subscriptionLimits.dentists',
  patients: 'subscriptionLimits.patients',
  appointments: 'subscriptionLimits.appointments',
  teamMembers: 'subscriptionLimits.teamMembers',
  storage: 'subscriptionLimits.storage'
};

const DEFAULT_PLAN: SubscriptionPlan = 'starter';

export const useSubscriptionUsageStore = create<SubscriptionUsageState>(
  (set, get) => ({
    usage: null,
    plan: null,
    isLoading: false,

    setUsage: (usage) => set({ usage }),

    setPlan: (plan) => set({ plan }),

    setLoading: (loading) => set({ isLoading: loading }),

    getUsageDetail: (type) => {
      const { usage } = get();
      if (!usage) return null;
      const key = LIMIT_TYPE_TO_USAGE_KEY[type];
      return usage[key] ?? null;
    },

    canCreate: (type) => {
      const { usage, plan } = get();
      const effectivePlan = plan ?? DEFAULT_PLAN;
      const tierLimit = getLimitForType(
        effectivePlan,
        type as ConstantLimitType
      );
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
  })
);
