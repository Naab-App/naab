import type { AdminUserListItem } from '@/lib/convex/data/admin-users/types';

type AdminUserSubscription = NonNullable<AdminUserListItem['subscription']>;

const DAY_MS = 24 * 60 * 60 * 1000;

function parseTrialEndTimestamp(trialEnd: string): number | null {
  const timestamp = new Date(trialEnd).getTime();

  return Number.isFinite(timestamp) ? timestamp : null;
}

export function isActiveFreeTrial(
  subscription: AdminUserSubscription | null | undefined,
  referenceTimestamp: number = Date.now()
): boolean {
  if (subscription?.status !== 'trialing' || subscription.isTrialExpired) {
    return false;
  }
  if (!subscription.trialEnd) {
    return false;
  }
  const trialEndTimestamp = parseTrialEndTimestamp(subscription.trialEnd);

  return trialEndTimestamp !== null && trialEndTimestamp > referenceTimestamp;
}

export function isClinicAccessBlocked(
  subscription: AdminUserSubscription | null | undefined
): boolean {
  return subscription != null && !subscription.hasAccess;
}

export function resolveTrialDaysRemaining(
  subscription: AdminUserSubscription | null | undefined,
  referenceTimestamp: number = Date.now()
): number | null {
  if (!isActiveFreeTrial(subscription, referenceTimestamp) || !subscription) {
    return null;
  }
  if (!subscription.trialEnd) {
    return null;
  }
  const trialEndTimestamp = parseTrialEndTimestamp(subscription.trialEnd);
  if (trialEndTimestamp === null) {
    return null;
  }

  return Math.ceil((trialEndTimestamp - referenceTimestamp) / DAY_MS);
}
