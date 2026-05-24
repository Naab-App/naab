import type { AdminUserListItem } from '@/lib/convex/data/admin-users';

export type AdminUserAgeGroup = 'new' | 'old';

export interface AdminUser {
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
