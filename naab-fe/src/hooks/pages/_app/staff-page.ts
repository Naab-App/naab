import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  StaffPageDentistRow,
  StaffPageMemberRow,
  StaffPagePendingRow
} from '@/@types/pages/pages/_app/staff';
import { queryClient } from '@/lib/convex/client';
import { clinics as clinicHooks } from '@/lib/convex/data/clinics';
import { hooks as staffHooks } from '@/lib/convex/data/staff';
import type {
  GetStaffMembersQueryParams,
  StaffMemberRow,
  StaffSortBy
} from '@/lib/convex/data/staff';
import { warmRouteDataForPath } from '@/lib/routing/app-route-data-warmers';
import type { StaffSearch } from '@/schemas/routes/_app/staff';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { STAFF_NOTIFICATION_SCROLL_TARGET_STORAGE_KEY } from '@/constants/core/notifications-popover';
import { getStaffFilterFields } from '@/constants/pages/_app/staff/filter-fields';
import { useServerAdvancedFilters } from '@/hooks/common/server-advanced-filters';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import { useTableSort } from '@/hooks/common/sorting';
import { useUrlFilterSync } from '@/hooks/common/url-filter-sync';
import {
  type StaffMember,
  type StaffTabFilter,
  useStaff
} from '@/hooks/pages/_app/staff';

const STAFF_SORT_MAPPING: ColumnSortMapping<StaffSortBy> = {
  name: 'name',
  role: 'role',
  commissionRate: 'commissionRate',
  createdAt: 'createdAt'
};

const DEFAULT_TAB_FILTER: StaffTabFilter = 'all';

function readStaffNotificationScrollTargetId(): string | null {
  if (typeof window === 'undefined') {
    return null;
  }

  const value = window.sessionStorage.getItem(
    STAFF_NOTIFICATION_SCROLL_TARGET_STORAGE_KEY
  );

  return value && value.trim().length > 0 ? value : null;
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
  const { tab, filters, memberId } = useSearch({ from: '/_app/staff' });
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const [staffScrollTargetId, setStaffScrollTargetId] = useState(
    readStaffNotificationScrollTargetId
  );
  const warmedPermissionRouteMemberIdsRef = useRef<Set<string>>(new Set());
  const staffFilterFields = useMemo(() => getStaffFilterFields(t), [t]);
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
    enabled: !!activeClinicId
  });
  const sourceMemberRowsQuery = staffHooks.useGetStaffMembers(
    {},
    {
      enabled: !!activeClinicId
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

  const warmStaffPermissionRoute = useCallback((memberId: string) => {
    const warmedMemberIds = warmedPermissionRouteMemberIdsRef.current;

    if (warmedMemberIds.has(memberId)) {
      return;
    }

    warmedMemberIds.add(memberId);

    void (async () => {
      try {
        await Promise.all([
          warmRouteDataForPath(queryClient, `/staff/${memberId}`, {}),
          import('@/pages/_app/staff-detail')
        ]);
      } catch {
        warmedMemberIds.delete(memberId);
      }
    })();
  }, []);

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
      warmStaffPermissionRoute(staff.memberId);
      navigate({
        to: '/staff/$memberId',
        params: { memberId: staff.memberId }
      });
    },
    [navigate, warmStaffPermissionRoute]
  );

  const handleActiveStaffHover = useCallback(
    (staff: StaffMember) => {
      warmStaffPermissionRoute(staff.memberId);
    },
    [warmStaffPermissionRoute]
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
    onActiveStaffHover: handleActiveStaffHover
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

  return {
    staff,
    advancedFilters: tableFilters.advancedFilters,
    onSearchChange: setSearch,
    isSourceEmpty:
      sourceMemberRowsQuery.data !== undefined &&
      sourceMemberRowsQuery.data.length === 0,
    highlightedRowId,
    onHighlightHandled: handleStaffHighlightHandled,
    tableSort
  };
}
