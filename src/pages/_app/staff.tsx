import { useCallback, useMemo, useState } from 'react';
import type { StaffSortBy } from '@/api/clinics/types';
import {
  api as convexApi,
  type ConvexClinicMemberRow
} from '@/lib/convex/api';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { useQuery } from 'convex/react';
import { StaffTable } from '@/components/pages/_app/staff/staff-table/staff-table';
import { useServerAdvancedFilters } from '@/hooks/common/server-advanced-filters';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import { useServerSort } from '@/hooks/common/sorting';
import { useStaff } from '@/hooks/pages/_app/staff';
import { useStaffFilterFields } from '@/hooks/pages/_app/staff/filter-fields';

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

function splitConvexMembers(rows: ConvexClinicMemberRow[] | undefined): {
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

export function StaffPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const { filters } = useSearch({ from: '/_app/staff' });
  const staffFilterFields = useStaffFilterFields();
  const serverSort = useServerSort(STAFF_SORT_MAPPING);

  const handleFiltersChange = useCallback(
    (encoded: string | undefined) => {
      navigate({
        from: '/staff',
        to: '/staff',
        search: (prev) => ({ ...prev, filters: encoded }),
        replace: true
      });
    },
    [navigate]
  );

  const serverFilters = useServerAdvancedFilters({
    fields: staffFilterFields,
    feature: 'staff',
    initialFilterParam: filters,
    onFiltersChange: handleFiltersChange
  });

  const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
  const activeClinic = useQuery(
    convexApi.clinics.getActive,
    convexAuthedQuerySkip ? 'skip' : {}
  );
  const activeClinicId = activeClinic?.id ?? null;
  const memberRows = useQuery(
    convexApi.clinicMembers.list,
    convexAuthedQuerySkip || !activeClinicId
      ? 'skip'
      : { clinicId: activeClinicId }
  );

  const { members, pending, dentists } = useMemo(
    () => splitConvexMembers(memberRows),
    [memberRows]
  );

  const filteredMembers = useMemo(() => {
    if (!search) {
      return members;
    }

    const needle = search.toLowerCase();

    return members.filter((member) => {
      const name = member.user?.name?.toLowerCase() ?? '';
      const email = member.user?.email?.toLowerCase() ?? '';

      return name.includes(needle) || email.includes(needle);
    });
  }, [members, search]);

  const filteredPending = useMemo(() => {
    if (!search) {
      return pending;
    }

    const needle = search.toLowerCase();

    return pending.filter((invite) =>
      invite.email.toLowerCase().includes(needle)
    );
  }, [pending, search]);

  // `useStaff` expects a DentistListResponse shape (`.data` array). We
  // synthesize the minimum the lookup code paths need.
  const dentistsData = useMemo(
    () =>
      ({
        data: dentists,
        total: dentists.length,
        page: 1,
        perPage: dentists.length
      }) as never,
    [dentists]
  );

  const staff = useStaff({
    membersData: filteredMembers,
    invitationsData: filteredPending,
    dentistsData,
    isLoading:
      !convexAuthedQuerySkip &&
      Boolean(activeClinicId) &&
      memberRows === undefined,
    isFetching: false,
    tableSorting: serverSort.sorting
  });

  // With Convex we're fully client-driven, so there is no tab-specific
  // server payload to prefetch; prefetching stays a no-op here.
  const prefetchTabData = useCallback(async () => {}, []);

  return (
    <StaffTable
      staff={staff}
      onTabPrefetch={prefetchTabData}
      advancedFilters={serverFilters.advancedFilters}
      onSearchChange={setSearch}
      serverSort={serverSort}
    />
  );
}
