import { create } from 'zustand';

import type { LimitType, SubscriptionUsageResponse, UsageDetail } from '@/api/subscriptions/types';
import { i18n } from '@/integrations/i18n';

interface LimitCheckResult {
  allowed: boolean;
  used: number;
  limit: number;
  remaining: number;
  unlimited: boolean;
  message: string | null;
}

interface SubscriptionUsageState {
  usage: SubscriptionUsageResponse | null;
  isLoading: boolean;
  setUsage: (usage: SubscriptionUsageResponse | null) => void;
  setLoading: (loading: boolean) => void;
  canCreate: (type: LimitType) => LimitCheckResult;
  getUsageDetail: (type: LimitType) => UsageDetail | null;
}

const LIMIT_TYPE_TO_USAGE_KEY: Record<LimitType, keyof SubscriptionUsageResponse> = {
  branches: 'branches',
  dentists: 'dentists',
  patients: 'patients',
  appointments: 'appointmentsThisMonth',
  teamMembers: 'teamMembers'
};

const LIMIT_TYPE_TO_TRANSLATION_KEY: Record<LimitType, string> = {
  branches: 'subscriptionLimits.branches',
  dentists: 'subscriptionLimits.dentists',
  patients: 'subscriptionLimits.patients',
  appointments: 'subscriptionLimits.appointments',
  teamMembers: 'subscriptionLimits.teamMembers'
};

export const useSubscriptionUsageStore = create<SubscriptionUsageState>((set, get) => ({
  usage: null,
  isLoading: false,

  setUsage: (usage) => set({ usage }),

  setLoading: (loading) => set({ isLoading: loading }),

  getUsageDetail: (type) => {
    const { usage } = get();
    if (!usage) return null;
    const key = LIMIT_TYPE_TO_USAGE_KEY[type];
    return usage[key] ?? null;
  },

  canCreate: (type) => {
    const { usage } = get();

    // If no usage data yet, allow action (will be checked server-side)
    if (!usage) {
      return {
        allowed: true,
        used: 0,
        limit: 0,
        remaining: 0,
        unlimited: false,
        message: null
      };
    }

    const key = LIMIT_TYPE_TO_USAGE_KEY[type];
    const detail = usage[key];

    if (!detail) {
      return {
        allowed: true,
        used: 0,
        limit: 0,
        remaining: 0,
        unlimited: false,
        message: null
      };
    }

    // Unlimited means no restriction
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

    // Check if user has remaining quota
    const allowed = detail.remaining > 0;

    return {
      allowed,
      used: detail.used,
      limit: detail.limit,
      remaining: detail.remaining,
      unlimited: false,
      message: allowed
        ? null
        : i18n.t(LIMIT_TYPE_TO_TRANSLATION_KEY[type], {
            used: detail.used,
            limit: detail.limit
          })
    };
  }
}));
