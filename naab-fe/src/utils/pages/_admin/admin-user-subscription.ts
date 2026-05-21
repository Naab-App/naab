import type { AdminUserListItem } from '@/lib/convex/data/admin-users/types';
import type { AdminUser } from '@/hooks/pages/_admin/users';

type AdminUserSubscription = AdminUser['subscription'];

export function getSubscriptionTargetClinicId(user: AdminUser): string | null {
  return user.subscription?.clinicId ?? user.currentClinicId;
}

export function isSubscriptionAccessEnded(user: AdminUser): boolean {
  return (
    getSubscriptionTargetClinicId(user) !== null &&
    !user.subscription?.hasAccess
  );
}

export function isActiveFreeTrial(
  subscription:
    | AdminUserSubscription
    | AdminUserClinicSubscription
    | null
    | undefined,
  referenceTimestamp: number = Date.now()
): boolean {
  if (subscription?.status !== 'trialing' || subscription.isTrialExpired) {
    return false;
  }

  if (!subscription.trialEnd) {
    return false;
  }

  const trialEndTimestamp = new Date(subscription.trialEnd).getTime();

  return (
    Number.isFinite(trialEndTimestamp) && trialEndTimestamp > referenceTimestamp
  );
}

type AdminUserClinicSubscription = NonNullable<
  AdminUserListItem['subscription']
>;

const DAY_MS = 24 * 60 * 60 * 1000;

export function isClinicAccessBlocked(
  subscription: AdminUserClinicSubscription | null | undefined
): boolean {
  return (
    subscription !== null &&
    subscription !== undefined &&
    !subscription.hasAccess
  );
}

export function resolveTrialDaysRemaining(
  subscription: AdminUserClinicSubscription | null | undefined,
  referenceTimestamp: number = Date.now()
): number | null {
  if (!isActiveFreeTrial(subscription, referenceTimestamp)) {
    return null;
  }

  if (!subscription?.trialEnd) {
    return null;
  }

  const trialEndTimestamp = new Date(subscription.trialEnd).getTime();
  if (!Number.isFinite(trialEndTimestamp)) {
    return null;
  }

  const remainingMs = trialEndTimestamp - referenceTimestamp;
  if (remainingMs <= 0) {
    return null;
  }

  return Math.ceil(remainingMs / DAY_MS);
}
