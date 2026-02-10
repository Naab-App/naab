import { useCallback, useEffect, useRef, useState } from 'react';

import { useQueryClient } from '@tanstack/react-query';
import { useSearch } from '@tanstack/react-router';
import type { SortingState } from '@tanstack/react-table';

import { api } from '@/api';
import type { GetBranchesQueryParams } from '@/api/branches';
import { createEmptyPaginatedResponse } from '@/api/common';
import { PageLayout } from '@/components/common/page-layout';
import { BranchesTable } from '@/components/pages/_app/branches';
import { PERMISSIONS } from '@/constants/core/permissions';
import {
  buildQueryParams,
  getSortingParams,
  usePermissions
} from '@/hooks/common';
import { useBranches } from '@/hooks/pages/_app/branches';
import type { BranchesSearch } from '@/schemas/routes/_app/branches';

const branchSortFieldMap = {
  name: 'name',
  phone: 'phone',
  address: 'address',
  createdAt: 'createdAt',
  status: 'isActive'
} as const;

type BranchSortField = 'createdAt' | 'name' | 'phone' | 'address' | 'isActive';

const DEFAULT_PAGE_SIZE = 10;

export function BranchesPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [sorting, setSorting] = useState<SortingState>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const { tab } = useSearch({ from: '/_app/branches' });
  const { hasPermission } = usePermissions();
  const canReadBranches = hasPermission(PERMISSIONS.BRANCHES_READ);
  const prevTabRef = useRef(tab);

  useEffect(() => {
    if (prevTabRef.current === tab) {
      return;
    }
    prevTabRef.current = tab;
    setPage(1);
  }, [tab]);

  const sortingParams = getSortingParams<BranchSortField>(
    sorting,
    branchSortFieldMap
  );

  const buildBranchesQueryParams = useCallback(
    (
      tabValue: BranchesSearch['tab'],
      pageValue: number
    ): NonNullable<GetBranchesQueryParams> => {
      const isActiveFilter =
        tabValue === 'active'
          ? true
          : tabValue === 'inactive'
            ? false
            : undefined;
      return {
        page: pageValue,
        limit: pageSize,
        ...(search ? { search } : {}),
        ...(typeof isActiveFilter === 'boolean'
          ? { isActive: isActiveFilter }
          : {}),
        ...(sortingParams.sortBy
          ? { sortBy: sortingParams.sortBy, sortOrder: sortingParams.sortOrder }
          : {})
      };
    },
    [pageSize, search, sortingParams.sortBy, sortingParams.sortOrder]
  );

  const queryParams = buildBranchesQueryParams(tab, page);

  const branchesQuery = api.branches.hooks.useGetBranches(
    buildQueryParams(queryParams),
    { enabled: canReadBranches }
  );
  const branchesData = branchesQuery.data;

  const handleSearchChange = useCallback((value: string) => {
    setSearch(value);
    setPage(1);
  }, []);

  const handleSortingChange = useCallback((newSorting: SortingState) => {
    setSorting(newSorting);
    setPage(1);
  }, []);

  const handlePageChange = useCallback((newPage: number) => {
    setPage(newPage);
  }, []);

  const handlePageSizeChange = useCallback((newSize: number) => {
    setPageSize(newSize);
    setPage(1);
  }, []);

  const prefetchTabData = useCallback(
    async (value: NonNullable<BranchesSearch['tab']>) => {
      if (!canReadBranches) {
        return;
      }
      await queryClient.ensureQueryData(
        api.branches.queryOptions.list(
          buildQueryParams(buildBranchesQueryParams(value, 1))
        )
      );
    },
    [buildBranchesQueryParams, canReadBranches, queryClient]
  );

  const branches = useBranches({
    branchesData:
      branchesData ?? createEmptyPaginatedResponse({ limit: pageSize }),
    isFetching: branchesQuery.isFetching,
    onSearchChange: handleSearchChange,
    onSortingChange: handleSortingChange,
    initialSorting: sorting,
    serverPagination: {
      page,
      pageSize,
      total: branchesData?.meta?.total,
      onPageChange: handlePageChange,
      onPageSizeChange: handlePageSizeChange
    }
  });

  return (
    <PageLayout>
      <BranchesTable branches={branches} onTabPrefetch={prefetchTabData} />
    </PageLayout>
  );
}
