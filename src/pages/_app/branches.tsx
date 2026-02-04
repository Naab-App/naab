import { useCallback, useState } from 'react';

import { api } from '@/api';
import type { GetBranchesQueryParams } from '@/api/branches';
import { createEmptyPaginatedResponse } from '@/api/common';
import { useSearch } from '@tanstack/react-router';
import type { SortingState } from '@tanstack/react-table';

import { PageLayout } from '@/components/common/page-layout';
import { BranchesTable } from '@/components/pages/_app/branches';
import { PERMISSIONS } from '@/constants/core/permissions';
import {
  buildQueryParams,
  getSortingParams,
  usePermissions
} from '@/hooks/common';
import { useBranches } from '@/hooks/pages/_app/branches';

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
  const [search, setSearch] = useState('');
  const [sorting, setSorting] = useState<SortingState>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const { tab } = useSearch({ from: '/_app/branches' });
  const { hasPermission } = usePermissions();
  const canReadBranches = hasPermission(PERMISSIONS.BRANCHES_READ);

  const sortingParams = getSortingParams<BranchSortField>(
    sorting,
    branchSortFieldMap
  );

  const isActiveFilter =
    tab === 'active' ? true : tab === 'inactive' ? false : undefined;

  const queryParams: GetBranchesQueryParams = {
    page,
    limit: pageSize,
    ...(search ? { search } : {}),
    ...(typeof isActiveFilter === 'boolean'
      ? { isActive: isActiveFilter }
      : {}),
    ...(sortingParams.sortBy
      ? { sortBy: sortingParams.sortBy, sortOrder: sortingParams.sortOrder }
      : {})
  };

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

  const branches = useBranches({
    branchesData: branchesData ?? createEmptyPaginatedResponse({ limit: pageSize }),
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
      <BranchesTable branches={branches} />
    </PageLayout>
  );
}
