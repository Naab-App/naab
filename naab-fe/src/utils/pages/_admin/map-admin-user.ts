import type { AdminUserListItem } from '@/lib/convex/data/admin-users';
import type { AdminUser } from '@/@types/pages/_admin/admin-user';
import { resolveTrialDaysRemaining } from '@/utils/pages/_admin/admin-user-subscription';

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

export function mapAdminUserListItem(
  user: AdminUserListItem,
  referenceTimestamp: number
): AdminUser {
  const currentClinicId =
    user.currentClinic?.id ?? user.subscription?.clinicId ?? null;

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
    ageGroup:
      new Date(user.joinedAt).getTime() < referenceTimestamp - THIRTY_DAYS_MS
        ? 'old'
        : 'new',
    archivedAt: user.archivedAt,
    archiveReason: user.archiveReason,
    joinedClinicsCount: user.joinedClinicsCount,
    currentClinicId,
    defaultClinicId: user.clinics[0]?.id ?? currentClinicId,
    subscription: user.subscription,
    trialDaysRemaining: resolveTrialDaysRemaining(
      user.subscription,
      referenceTimestamp
    )
  };
}
