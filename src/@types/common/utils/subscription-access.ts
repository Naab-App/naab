import type {
  ClinicWithOwner,
  SubscriptionInfoResponse
} from '@/lib/convex/api';

export type SubscriptionBlockerReason =
  | 'trial-expired'
  | 'subscription-required';

export type SubscriptionAccessSnapshot = Pick<
  SubscriptionInfoResponse,
  'hasAccess' | 'isTrialExpired' | 'status'
>;

export type ClinicAccessSnapshot = Pick<
  ClinicWithOwner,
  'hasAccess' | 'isTrialExpired'
>;
