import type { ClinicWithOwner } from '@/lib/domain-types/clinics';
import type { SubscriptionInfoResponse } from '@/lib/domain-types/subscriptions';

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

export function getClinicListBlockerReason(
  clinics: ClinicAccessSnapshot[]
): SubscriptionBlockerReason | null {
  if (clinics.length === 0 || clinics.some((clinic) => clinic.hasAccess)) {
    return null;
  }

  return clinics.every((clinic) => clinic.isTrialExpired)
    ? 'trial-expired'
    : 'subscription-required';
}
