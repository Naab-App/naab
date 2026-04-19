import type { ClinicWithOwner } from '@/api/clinics/types';
import type { SubscriptionInfoResponse } from '@/api/subscriptions/types';

export type SubscriptionBlockerReason =
  | 'trial-expired'
  | 'subscription-required';

type SubscriptionAccessSnapshot = Pick<
  SubscriptionInfoResponse,
  'hasAccess' | 'isTrialExpired' | 'status'
>;

type ClinicAccessSnapshot = Pick<
  ClinicWithOwner,
  'hasAccess' | 'isTrialExpired'
>;

export function getSubscriptionBlockerReason(
  snapshot?: SubscriptionAccessSnapshot | null
): SubscriptionBlockerReason | null {
  if (!snapshot || snapshot.hasAccess) {
    return null;
  }

  if (snapshot.isTrialExpired || snapshot.status === 'trialing') {
    return 'trial-expired';
  }

  return 'subscription-required';
}
