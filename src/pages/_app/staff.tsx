import { useCallback, useEffect, useRef, useState } from 'react';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useSearch } from '@tanstack/react-router';
import type { SortingState } from '@tanstack/react-table';

import { api } from '@/api';
import type { ListClinicStaffParams } from '@/api/clinics';
import { PageLayout } from '@/components/common/page-layout';
import { StaffTable } from '@/components/pages/_app/staff';
import { PERMISSIONS } from '@/constants/core/permissions';
import {
  getSortingParams,
  usePermissions
} from '@/hooks/common';
import { useStaff } from '@/hooks/pages/_app/staff';
import type { StaffSearch } from '@/schemas/routes/_app/staff';

const DEFAULT_PAGE_SIZE = 10;
const staffSortFieldMap = {
  name: 'name',
  role: 'role',
  createdAt: 'createdAt'
} as const;

type StaffSortField = 'createdAt' | 'name' | 'role';

export function StaffPage() {
  const queryClient = useQueryClient();
  const { hasPermission } = usePermissions();
  const canReadStaff = hasPermission(PERMISSIONS.STAFF_READ);
  const { tab } = useSearch({ from: '/_app/staff' });
  const [sorting, setSorting] = useState<SortingState>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const prevTabRef = useRef(tab);

  useEffect(() => {
    if (prevTabRef.current === tab) {
      return;
    }
    prevTabRef.current = tab;
    setPage(1);
  }, [tab]);

  const sortingParams = getSortingParams<StaffSortField>(
    sorting,
    staffSortFieldMap
  );

  const buildStaffQueryParams = useCallback(
    (
      tabValue: StaffSearch['tab'],
      pageValue: number
    ): ListClinicStaffParams => {
      const roleFilter = tabValue && tabValue !== 'all' ? tabValue : undefined;
      return {
        page: pageValue,
        limit: pageSize,
        ...(roleFilter ? { role: roleFilter } : {}),
        ...(sortingParams.sortBy
          ? { sortBy: sortingParams.sortBy, sortOrder: sortingParams.sortOrder }
          : {})
      };
    },
    [pageSize, sortingParams.sortBy, sortingParams.sortOrder]
  );

  const staffQueryParams = buildStaffQueryParams(tab, page);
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

  const prefetchTabData = useCallback(
    async (value: string) => {
      if (!canReadStaff) {
        return;
      }
      await queryClient.ensureQueryData(
        api.clinics.queryOptions.staffList(
          buildStaffQueryParams(value as StaffSearch['tab'], 1)
        )
      );
    },
    [buildStaffQueryParams, canReadStaff, queryClient]
  );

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
      <StaffTable staff={staff} onTabPrefetch={prefetchTabData} />
    </PageLayout>
  );
}
