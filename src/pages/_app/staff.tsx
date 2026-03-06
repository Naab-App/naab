import { useCallback, useMemo, useState } from 'react';
import { api } from '@/api';
import type { ListClinicStaffParams, StaffSortBy } from '@/api/clinics/types';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useSearch } from '@tanstack/react-router';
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

export function StaffPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { hasPermission } = usePermissions();
  const canReadStaff = hasPermission(PERMISSIONS.STAFF_READ);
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

  const queryParams = useMemo(() => {
    const params: ListClinicStaffParams = {};
    if (search) {
      params.search = search;
    }
    if (serverFilters.serializedFilter) {
      params.filter = serverFilters.serializedFilter;
    }
    if (serverSort.sortParams.sortBy) {
      params.sortBy = serverSort.sortParams.sortBy;
      params.sortOrder = serverSort.sortParams.sortOrder;
    }

    return Object.keys(params).length > 0 ? params : undefined;
  }, [search, serverFilters.serializedFilter, serverSort.sortParams]);

  const staffQuery = api.clinics.hooks.useListClinicStaff(queryParams, {
    enabled: canReadStaff
  });
  const { data: dentistsData } = useQuery({
    ...api.dentists.queryOptions.list(),
    enabled: canReadStaff
  });

  const prefetchTabData = useCallback(async () => {
    if (!canReadStaff) {
      return;
    }
    await queryClient.ensureQueryData(
      api.clinics.queryOptions.staffList(undefined)
    );
  }, [canReadStaff, queryClient]);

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
    />
  );
}
