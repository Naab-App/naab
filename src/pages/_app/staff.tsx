import { useCallback, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSearch } from '@tanstack/react-router';
import type { SortingState } from '@tanstack/react-table';

import { api } from '@/api';
import { PageLayout } from '@/components/common/page-layout';
import { StaffTable } from '@/components/pages/_app/staff';
import { PERMISSIONS } from '@/constants/core/permissions';
import {
  buildQueryParams,
  getSortingParams,
  usePermissions
} from '@/hooks/common';
import { useStaff } from '@/hooks/pages/_app/staff';

const DEFAULT_PAGE_SIZE = 10;
const staffSortFieldMap = {
  name: 'name',
  role: 'role',
  createdAt: 'createdAt'
} as const;

type StaffSortField = 'createdAt' | 'name' | 'role';

export function StaffPage() {
  const { hasPermission } = usePermissions();
  const canReadStaff = hasPermission(PERMISSIONS.STAFF_READ);
  const { tab } = useSearch({ from: '/_app/staff' });
  const [sorting, setSorting] = useState<SortingState>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);

  const roleFilter = tab && tab !== 'all' ? tab : undefined;
  const sortingParams = getSortingParams<StaffSortField>(
    sorting,
    staffSortFieldMap
  );

  const staffQueryParams = buildQueryParams({
    page,
    limit: pageSize,
    ...(roleFilter ? { role: roleFilter } : {}),
    ...(sortingParams.sortBy
      ? { sortBy: sortingParams.sortBy, sortOrder: sortingParams.sortOrder }
      : {})
  });
  const staffQuery = api.clinics.hooks.useListClinicStaff(staffQueryParams, {
    enabled: canReadStaff
  });
  const { data: dentistsData } = useQuery({
    ...api.dentists.queryOptions.list(),
    enabled: canReadStaff
  });

  const handlePageChange = useCallback((newPage: number) => {
    setPage(newPage);
  }, []);

  const handlePageSizeChange = useCallback((newSize: number) => {
    setPageSize(newSize);
    setPage(1);
  }, []);

  const handleSortingChange = useCallback((newSorting: SortingState) => {
    setSorting(newSorting);
    setPage(1);
  }, []);

  const staff = useStaff({
    membersData: staffQuery.data?.members ?? [],
    invitationsData: staffQuery.data?.invitations ?? [],
    dentistsData: dentistsData ?? null,
    isFetching: staffQuery.isFetching,
    onSortingChange: handleSortingChange,
    initialSorting: sorting,
    serverPagination: {
      page,
      pageSize,
      total: staffQuery.data?.meta?.total,
      onPageChange: handlePageChange,
      onPageSizeChange: handlePageSizeChange
    }
  });

  return (
    <PageLayout>
      <StaffTable staff={staff} />
    </PageLayout>
  );
}
