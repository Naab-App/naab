import { useCallback, useEffect, useMemo, useState } from 'react';
import type { DataTablePageProps } from '@/@types/common/components/data-table/data-table-page';
import type {
  StaffPageDentistRow,
  StaffPageMemberRow,
  StaffPagePendingRow
} from '@/@types/pages/pages/_app/staff';
import { PERMISSIONS } from '@/constants/core/permissions';
import { clinics as clinicHooks } from '@/lib/convex/data/clinics';
import { hooks as staffHooks } from '@/lib/convex/data/staff';
import type {
  GetStaffMembersQueryParams,
  StaffMemberRow,
  StaffSortBy
} from '@/lib/convex/data/staff';
import type { StaffSearch } from '@/schemas/routes/_app/staff';
import { formatUserDisplayName } from '@naab/shared/display-name';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { STAFF_NOTIFICATION_SCROLL_TARGET_STORAGE_KEY } from '@/constants/core/notifications-popover';
import { useServerAdvancedFilters } from '@/hooks/common/server-advanced-filters';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import { useTableSort } from '@/hooks/common/sorting';
import { useTableFilterFields } from '@/hooks/common/table-filter-fields';
import { useUrlFilterSync } from '@/hooks/common/url-filter-sync';
import {
  type StaffMember,
  type StaffTabFilter,
  useStaff,
  useStaffColumns
} from '@/hooks/pages/_app/staff';

const STAFF_HIGHLIGHTED_ROW_CLASS_NAME =
  '[&>td]:bg-primary/10 [&:hover>td]:bg-primary/10';

export type StaffPageHook = ReturnType<typeof useStaffPage>;
import { getTrimmedName } from '@/utils/common/trimmed-string';

const STAFF_SORT_MAPPING: ColumnSortMapping<StaffSortBy> = {
  name: 'name',
  role: 'role',
  commissionRate: { field: 'commissionRate', type: 'number' },
  createdAt: { field: 'createdAt', type: 'date' }
};

const DEFAULT_TAB_FILTER: StaffTabFilter = 'all';

function readStaffNotificationScrollTargetId(): string | null {
  if (typeof window === 'undefined') {
    return null;
  }

  const value = window.sessionStorage.getItem(
    STAFF_NOTIFICATION_SCROLL_TARGET_STORAGE_KEY
  );

  return getTrimmedName(value);
}

function clearStaffNotificationScrollTargetId() {
  if (typeof window === 'undefined') {
    return;
  }

  window.sessionStorage.removeItem(
    STAFF_NOTIFICATION_SCROLL_TARGET_STORAGE_KEY
  );
}

function resolveStaffHighlightMemberId(
  staff: StaffMember[],
  targetId: string | null | undefined
): string | undefined {
  if (!targetId) {
    return undefined;
  }

  return staff.find(
    (row) => row.memberId === targetId || row.odataUserId === targetId
  )?.memberId;
}

function memberDisplayName(
  user: NonNullable<StaffMemberRow['user']>
): string | null {
  const displayName = formatUserDisplayName(user, '');

  return displayName.length > 0 ? displayName : null;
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
        color: row.color
      });
    }
  }

  return { members, pending, dentists };
}

export function useStaffPage() {
  const navigate = useNavigate();
  const { tab, filters, memberId } = useSearch({ from: '/_app/staff' });
  const [search, setSearch] = useState('');
  const [staffScrollTargetId, setStaffScrollTargetId] = useState(
    readStaffNotificationScrollTargetId
  );
  const staffColumns = useStaffColumns();
  const staffFilterFields = useTableFilterFields(staffColumns);
  const tableSort = useTableSort(STAFF_SORT_MAPPING);

  const { onFiltersChange: handleFiltersChange } = useUrlFilterSync({
    to: '/staff'
  });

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
  }, [search, tableFilters.serializedFilter, tableSort.sortParams, tabFilter]);
  const memberRowsQuery = staffHooks.useGetStaffMembers(queryParams, {
    enabled: !!activeClinicId,
    errorDisplay: 'inline'
  });
  const sourceMemberRowsQuery = staffHooks.useGetStaffMembers(
    {},
    {
      enabled: !!activeClinicId,
      errorDisplay: 'silent'
    }
  );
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

  const handleActiveStaffClick = useCallback(
    (staff: StaffMember) => {
      navigate({
        to: '/staff/$memberId',
        params: { memberId: staff.memberId }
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
    onTabFilterChange: handleTabFilterChange,
    onActiveStaffClick: handleActiveStaffClick,
    onActiveStaffHover: undefined
  });
  const staffHighlightTargetId = memberId ?? staffScrollTargetId;
  const highlightedRowId = useMemo(
    () => resolveStaffHighlightMemberId(staff.data, staffHighlightTargetId),
    [staff.data, staffHighlightTargetId]
  );

  const handleStaffHighlightHandled = useCallback(() => {
    clearStaffNotificationScrollTargetId();
    setStaffScrollTargetId(null);

    if (!memberId) {
      return;
    }

    navigate({
      from: '/staff',
      to: '/staff',
      search: (prev) => ({ ...prev, memberId: undefined }),
      replace: true
    });
  }, [memberId, navigate]);

  useEffect(() => {
    if (!staffHighlightTargetId || memberRows === undefined) {
      return;
    }
    if (highlightedRowId) {
      return;
    }

    handleStaffHighlightHandled();
  }, [
    handleStaffHighlightHandled,
    highlightedRowId,
    memberRows,
    staffHighlightTargetId
  ]);

  const isSourceEmpty =
    sourceMemberRowsQuery.data !== undefined &&
    sourceMemberRowsQuery.data.length === 0;
  const onRetry = useCallback(() => {
    void memberRowsQuery.refetch();
  }, [memberRowsQuery]);

  const dataTablePageProps = useMemo(
    (): DataTablePageProps<StaffMember, unknown, StaffTabFilter> => ({
      tableId: 'staff',
      columns: staff.columns,
      data: staff.data,
      isLoading: staff.isLoading,
      isFetching: staff.isFetching,
      tabs: staff.tabs,
      action: staff.action,
      actionPermission: {
        allOf: [PERMISSIONS.STAFF_INVITE, PERMISSIONS.ROLES_READ]
      },
      rowActions: staff.rowActions,
      labels: staff.labels,
      isSourceEmpty,
      isError: memberRowsQuery.isError,
      onRetry,
      tabFilter: staff.tabFilter,
      onTabFilterChange: staff.handleTabFilterChange,
      advancedFilters: tableFilters.advancedFilters,
      onSearchChange: setSearch,
      onRowClick: staff.onRowClick,
      onRowHover: staff.onRowHover,
      isRowClickable: staff.isRowClickable,
      highlightedRowId,
      highlightedRowClassName: STAFF_HIGHLIGHTED_ROW_CLASS_NAME,
      instantHighlightedRowEntry: true,
      onHighlightHandled: handleStaffHighlightHandled,
      searchResetToken: highlightedRowId,
      getRowId: (row) => row.memberId,
      columnSortMapping: tableSort.columnSortMapping,
      clientSortedColumnIds: ['status'],
      onSortingChange: tableSort.onSortingChange,
      manualTabFilter: true
    }),
    [
      handleStaffHighlightHandled,
      highlightedRowId,
      isSourceEmpty,
      memberRowsQuery.isError,
      onRetry,
      staff.action,
      staff.columns,
      staff.data,
      staff.handleTabFilterChange,
      staff.isFetching,
      staff.isLoading,
      staff.isRowClickable,
      staff.labels,
      staff.onRowClick,
      staff.onRowHover,
      staff.rowActions,
      staff.tabFilter,
      staff.tabs,
      tableFilters.advancedFilters,
      tableSort.columnSortMapping,
      tableSort.onSortingChange
    ]
  );

  return {
    staff,
    dataTablePageProps
  };
}
