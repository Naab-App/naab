import { useCallback, useMemo, useState } from 'react';
import type {
  StaffPageDentistRow,
  StaffPageMemberRow,
  StaffPagePendingRow
} from '@/@types/pages/pages/_app/staff';
import { api as convexApi } from '@/lib/convex/api';
import type { ConvexClinicMemberRow, StaffSortBy } from '@/lib/convex/api';
import type { StaffSearch } from '@/schemas/routes/_app/staff';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { useQuery } from 'convex/react';
import { useServerAdvancedFilters } from '@/hooks/common/server-advanced-filters';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import { useServerSort } from '@/hooks/common/sorting';
import {
  useStaff,
  type StaffTabFilter
} from '@/hooks/pages/_app/staff';
import { useStaffFilterFields } from '@/hooks/pages/_app/staff/filter-fields';

const STAFF_SORT_MAPPING: ColumnSortMapping<StaffSortBy> = {
  name: 'name',
  role: 'role',
  commissionRate: 'commissionRate',
  createdAt: 'createdAt'
};

const DEFAULT_TAB_FILTER: StaffTabFilter = 'all';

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

export type UseStaffPageReturn = ReturnType<typeof useStaffPage>;

export function useStaffPage() {
  const navigate = useNavigate();
  const { tab, filters } = useSearch({ from: '/_app/staff' });
  const [search, setSearch] = useState('');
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

  const activeClinic = useQuery(convexApi.clinics.getActive, {});
  const activeClinicId = activeClinic?.id ?? null;
  const memberRows = useQuery(
    convexApi.clinicMembers.list,
    !activeClinicId ? 'skip' : {}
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

  const handleTabFilterChange = useCallback(
    (value: string) => {
      navigate({
        to: '/staff',
        search: (prev) => ({
          ...prev,
          tab:
            value === DEFAULT_TAB_FILTER
              ? undefined
              : (value as StaffSearch['tab'])
        })
      });
    },
    [navigate]
  );

  const staff = useStaff({
    membersData: filteredMembers,
    invitationsData: filteredPending,
    dentistsData,
    isLoading: Boolean(activeClinicId) && memberRows === undefined,
    isFetching: false,
    tableSorting: serverSort.sorting,
    tabFilter: (tab ?? DEFAULT_TAB_FILTER) as StaffTabFilter,
    onTabFilterChange: handleTabFilterChange
  });

  const prefetchTabData = useCallback(async () => {}, []);

  return {
    staff,
    onTabPrefetch: prefetchTabData,
    advancedFilters: serverFilters.advancedFilters,
    onSearchChange: setSearch,
    serverSort
  };
}
