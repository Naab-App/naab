import type {
  ClinicAccessSnapshot,
  SubscriptionAccessSnapshot,
  SubscriptionBlockerReason
} from '@/@types/common/utils/subscription-access';

export type { SubscriptionBlockerReason } from '@/@types/common/utils/subscription-access';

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
