import { useCallback, useMemo, useState } from 'react';
import type {
  StaffPageDentistRow,
  StaffPageMemberRow,
  StaffPagePendingRow
} from '@/@types/pages/pages/_app/staff';
import { clinics as clinicHooks } from '@/lib/convex/data/clinics';
import { hooks as staffHooks } from '@/lib/convex/data/staff';
import type {
  GetStaffMembersQueryParams,
  StaffMemberRow,
  StaffSortBy
} from '@/lib/convex/data/staff';
import type { StaffSearch } from '@/schemas/routes/_app/staff';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { getStaffFilterFields } from '@/constants/pages/_app/staff/filter-fields';
import { useServerAdvancedFilters } from '@/hooks/common/server-advanced-filters';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import { useTableSort } from '@/hooks/common/sorting';
import { type StaffTabFilter, useStaff } from '@/hooks/pages/_app/staff';

const STAFF_SORT_MAPPING: ColumnSortMapping<StaffSortBy> = {
  name: 'name',
  role: 'role',
  commissionRate: 'commissionRate',
  createdAt: 'createdAt'
};

const DEFAULT_TAB_FILTER: StaffTabFilter = 'all';

function memberDisplayName(
  user: NonNullable<StaffMemberRow['user']>
): string | null {
  const fromName = user.name?.trim();
  if (fromName) {
    return fromName;
  }

  const fromParts = [user.firstName, user.lastName]
    .filter((v) => !!v)
    .join(' ')
    .trim();

  return fromParts.length > 0 ? fromParts : null;
}

function splitConvexMembers(rows: StaffMemberRow[] | undefined): {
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
    if (row.status === 'pending') {
      pending.push({
        id: row.memberId,
        email: row.user?.email?.trim() ?? '',
        role: row.role ?? 'member',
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
      role: row.role ?? 'member',
      createdAt: new Date(row.acceptedAt ?? row.joinedAt),
      user: row.user
        ? {
            id: row.userId,
            name: memberDisplayName(row.user),
            email: row.user.email?.trim() ?? null,
            image: row.user.image ?? null
          }
        : undefined
    });

    if (row.dentistId) {
      dentists.push({
        id: row.dentistId,
        userId: row.userId,
        commissionRate: row.commissionRate,
        color: undefined
      });
    }
  }

  return { members, pending, dentists };
}

export type StaffPageResultHook = ReturnType<typeof useStaffPage>;

export function useStaffPage() {
  const navigate = useNavigate();
  const { tab, filters } = useSearch({ from: '/_app/staff' });
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const staffFilterFields = useMemo(() => getStaffFilterFields(t), [t]);
  const tableSort = useTableSort(STAFF_SORT_MAPPING);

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

  const tableFilters = useServerAdvancedFilters({
    fields: staffFilterFields,
    feature: 'staff',
    initialFilterParam: filters,
    onFiltersChange: handleFiltersChange
  });

  const activeClinic = clinicHooks.useGetActiveClinicSelection().data;
  const activeClinicId = activeClinic?.id ?? null;
  const tabFilter = (tab ?? DEFAULT_TAB_FILTER) as StaffTabFilter;
  const queryParams = useMemo<GetStaffMembersQueryParams>(() => {
    const params: GetStaffMembersQueryParams = {};
    const trimmedSearch = search.trim();

    if (
      tabFilter === 'owner' ||
      tabFilter === 'admin' ||
      tabFilter === 'dentist' ||
      tabFilter === 'receptionist' ||
      tabFilter === 'member'
    ) {
      params.role = tabFilter;
    }
    if (trimmedSearch) {
      params.search = trimmedSearch;
    }
    if (tableFilters.serializedFilter) {
      params.filter = tableFilters.serializedFilter;
    }
    if (tableSort.sortParams.sortBy) {
      params.sortBy = tableSort.sortParams.sortBy;
      params.sortOrder = tableSort.sortParams.sortOrder;
    }

    return params;
  }, [
    search,
    tableFilters.serializedFilter,
    tableSort.sortParams,
    tabFilter
  ]);
  const memberRowsQuery = staffHooks.useGetStaffMembers(queryParams, {
    enabled: !!activeClinicId
  });
  const memberRows = memberRowsQuery.data;

  const { members, pending, dentists } = useMemo(
    () => splitConvexMembers(memberRows),
    [memberRows]
  );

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
    membersData: members,
    invitationsData: pending,
    dentistsData,
    isLoading: !!activeClinicId && memberRowsQuery.isPending,
    isFetching: !!activeClinicId && memberRowsQuery.isFetching,
    tableSorting: tableSort.sorting,
    tabFilter,
    onTabFilterChange: handleTabFilterChange
  });

  return {
    staff,
    advancedFilters: tableFilters.advancedFilters,
    onSearchChange: setSearch,
    tableSort
  };
}
