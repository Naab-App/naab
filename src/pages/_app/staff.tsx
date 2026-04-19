import type { ClinicMemberRow } from '@/api/clinic-members/types';
import type { StaffSortBy } from '@/api/clinics/types';
import type { ColumnSortMapping } from '@/hooks/common/sorting';

const STAFF_SORT_MAPPING: ColumnSortMapping<StaffSortBy> = {
  name: 'name',
  role: 'role',
  commissionRate: 'commissionRate',
  createdAt: 'createdAt'
};

/**
 * Shape consumed by `useStaff` for active members.
 */
interface StaffPageMemberRow {
  id: string;
  userId: string;
  role: string;
  createdAt: Date;
  user?: {
    id: string;
    name: string;
    email: string;
    image?: string | null;
  };
}

/**
 * Shape consumed by `useStaff` for pending invites. We reuse the legacy
 * invitation layout (id / email / role / status / expiresAt / organizationId
 * / inviterId) so the existing client-side merging + rendering keeps working.
 */
interface StaffPagePendingRow {
  id: string;
  email: string;
  role: string;
  status: 'pending';
  expiresAt: Date;
  organizationId: string;
  inviterId: string;
}

/**
 * A synthetic dentist row in the shape `useStaff` expects for its per-user
 * dentist-metadata lookup map. We build this from the Convex members list
 * (which now carries `dentistId` + `commissionRate` inline on each row).
 */
interface StaffPageDentistRow {
  id: string;
  userId: string;
  commissionRate: number;
  color: string;
}

function splitConvexMembers(rows: ClinicMemberRow[] | undefined): {
  members: StaffPageMemberRow[];
  pending: StaffPagePendingRow[];
  dentists: StaffPageDentistRow[];
} {
  if (!rows) {
    return { members: [], pending: [], dentists: [] };
  }

  const members: StaffPageMemberRow[] = [];
  const pending: StaffPagePendingRow[] = [];
  const dentists: StaffPageDentistRow[] = [];

  for (const row of rows) {
    const fullName = [row.user?.firstName, row.user?.lastName]
      .filter(Boolean)
      .join(' ')
      .trim();
    const displayName = row.user?.name ?? (fullName || row.user?.email || '');

    if (row.status === 'pending') {
      pending.push({
        id: row.memberId,
        email: row.user?.email ?? '',
        role: row.role ?? 'dentist',
        status: 'pending',
        expiresAt: new Date(row.invitedAt ?? row.joinedAt),
        organizationId: '',
        inviterId: row.invitedBy ?? ''
      });
      continue;
    }

    members.push({
      id: row.memberId,
      userId: row.userId,
      role: row.role ?? 'dentist',
      createdAt: new Date(row.acceptedAt ?? row.joinedAt),
      user: {
        id: row.userId,
        name: displayName || 'Member',
        email: row.user?.email ?? '',
        image: row.user?.image ?? null
      }
    });

    if (row.dentistId) {
      dentists.push({
        id: row.dentistId,
        userId: row.userId,
        commissionRate: row.commissionRate ?? 0,
        color: '#4f46e5'
      });
    }
  }

  return { members, pending, dentists };
}
