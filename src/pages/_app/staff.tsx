import { useCallback, useMemo, useState } from 'react';
import { api } from '@/api';
import type { ListClinicStaffParams, StaffSortBy } from '@/api/clinics/types';
import {
  keepPreviousData,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';
import { getRouteApi, useNavigate, useSearch } from '@tanstack/react-router';
import { StaffTable } from '@/components/pages/_app/staff/staff-table/staff-table';
import { PERMISSIONS } from '@/constants/core/permissions';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import { useServerSort } from '@/hooks/common/sorting';
import { usePermissions } from '@/hooks/common/use-permissions';
import { useServerAdvancedFilters } from '@/hooks/common/use-server-advanced-filters';
import { useStaff } from '@/hooks/pages/_app/staff';
import { useStaffFilterFields } from '@/hooks/pages/_app/staff/filter-fields';

const STAFF_SORT_MAPPING: ColumnSortMapping<StaffSortBy> = {
  name: 'name',
  role: 'role',
  createdAt: 'createdAt'
};
const routeApi = getRouteApi('/_app/staff');

function buildStaffQueryParams(
  tab: string,
  search: string | undefined,
  filter: string | undefined
): ListClinicStaffParams {
  const params: ListClinicStaffParams = {};
  if (tab !== 'all') {
    params.role = tab;
  }
  if (search) {
    params.search = search;
  }
  if (filter) {
    params.filter = filter;
  }

  return params;
}

export function StaffPage() {
  const loaderData = routeApi.useLoaderData();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { hasPermission } = usePermissions();
  const canReadStaff = hasPermission(PERMISSIONS.STAFF_READ);
  const [search, setSearch] = useState('');
  const { tab, filters } = useSearch({ from: '/_app/staff' });
  const tabFilter = tab ?? 'all';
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

  const queryParams = useMemo(() => {
    const params = buildStaffQueryParams(
      tabFilter,
      search || undefined,
      serverFilters.serializedFilter
    );
    if (serverSort.sortParams.sortBy) {
      params.sortBy = serverSort.sortParams.sortBy;
      params.sortOrder = serverSort.sortParams.sortOrder;
    }

    return Object.keys(params).length > 0 ? params : undefined;
  }, [
    search,
    serverFilters.serializedFilter,
    serverSort.sortParams,
    tabFilter
  ]);

  const staffQuery = api.clinics.hooks.useListClinicStaff(queryParams, {
    enabled: canReadStaff,
    placeholderData: keepPreviousData
  });
  const { data: dentistsData } = useQuery({
    ...api.dentists.queryOptions.list(),
    enabled: canReadStaff
  });

  const prefetchTabData = useCallback(
    async (value: string) => {
      if (!canReadStaff) {
        return;
      }
      await queryClient.ensureQueryData(
        api.clinics.queryOptions.staffList(
          buildStaffQueryParams(value, undefined, undefined)
        )
      );
    },
    [canReadStaff, queryClient]
  );

  const staff = useStaff({
    membersData: staffQuery.data?.members ?? [],
    invitationsData: staffQuery.data?.invitations ?? [],
    dentistsData: dentistsData ?? null,
    isLoading: staffQuery.isLoading,
    isFetching: staffQuery.isFetching
  });

  return (
    <StaffTable
      staff={staff}
      onTabPrefetch={prefetchTabData}
      advancedFilters={serverFilters.advancedFilters}
      onSearchChange={setSearch}
      serverSort={serverSort}
      showInitialSkeleton={loaderData.showInitialSkeleton}
    />
  );
}
