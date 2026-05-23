import type { AdminUserListItem } from '@/lib/convex/data/admin-users';

export type AdminUserAgeGroup = 'new' | 'old';

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export interface AdminUserRow {
  id: string;
  name: string;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  phone: string | null;
  image: string | null;
  joinedAt: string;
  lastSeenAt: string | null;
  emailVerified: boolean;
  phoneVerified: boolean;
  isSuperAdmin: boolean;
  ageGroup: AdminUserAgeGroup;
  archivedAt: string | null;
  archiveReason: string | null;
  joinedClinicsCount: number;
  currentClinicId: string | null;
  defaultClinicId: string | null;
  subscription: AdminUserListItem['subscription'];
  trialDaysRemaining: number | null;
}

export function resolveAdminUserAgeGroup(
  joinedAt: string,
  referenceTimestamp: number
): AdminUserAgeGroup {
  return new Date(joinedAt).getTime() < referenceTimestamp - THIRTY_DAYS_MS
    ? 'old'
    : 'new';
}

export function resolveTrialDaysRemaining(
  subscription: AdminUserRow['subscription'],
  referenceTimestamp: number
): number | null {
  if (subscription?.status !== 'trialing' || subscription.isTrialExpired) {
    return null;
  }

  if (!subscription.trialEnd) {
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

export function mapAdminUserListItem(
  user: AdminUserListItem,
  referenceTimestamp: number
): AdminUserRow {
  return {
    id: user.id,
    name: user.name,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    phone: user.phone,
    image: user.image,
    joinedAt: user.joinedAt,
    lastSeenAt: user.lastSeenAt,
    emailVerified: user.emailVerified,
    phoneVerified: user.phoneVerified,
    isSuperAdmin: user.isSuperAdmin,
    ageGroup: resolveAdminUserAgeGroup(user.joinedAt, referenceTimestamp),
    archivedAt: user.archivedAt,
    archiveReason: user.archiveReason,
    joinedClinicsCount: user.joinedClinicsCount,
    currentClinicId:
      user.currentClinic?.id ?? user.subscription?.clinicId ?? null,
    defaultClinicId:
      user.clinics[0]?.id ??
      user.currentClinic?.id ??
      user.subscription?.clinicId ??
      null,
    subscription: user.subscription,
    trialDaysRemaining: resolveTrialDaysRemaining(
      user.subscription,
      referenceTimestamp
    )
  };
}
