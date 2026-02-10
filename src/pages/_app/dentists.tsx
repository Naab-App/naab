import { useCallback, useEffect, useRef, useState } from 'react';

import { useQueryClient } from '@tanstack/react-query';
import { useNavigate, useSearch } from '@tanstack/react-router';
import type { SortingState } from '@tanstack/react-table';

import { api } from '@/api';
import { createEmptyPaginatedResponse } from '@/api/common';
import type { GetDentistsQueryParams } from '@/api/dentists';
import { PageLayout } from '@/components/common/page-layout';
import { DentistsTable } from '@/components/pages/_app/dentists';
import { PERMISSIONS } from '@/constants/core/permissions';
import {
  buildQueryParams,
  getSortingParams,
  usePermissions
} from '@/hooks/common';
import { useDentists } from '@/hooks/pages/_app/dentists';
import type { DentistTabFilter } from '@/schemas/routes/_app/dentists';

const dentistSortFieldMap = {
  name: 'name',
  phone: 'phone',
  commissionRate: 'commissionRate'
} as const;

type DentistSortField = 'createdAt' | 'name' | 'phone' | 'commissionRate';

const DEFAULT_TAB_FILTER: DentistTabFilter = 'all';
const DEFAULT_PAGE_SIZE = 10;

function getHasCommissionParam(
  tab: DentistTabFilter
): 'true' | 'false' | undefined {
  if (tab === 'with_commission') {
    return 'true';
  }
  if (tab === 'without_commission') {
    return 'false';
  }
  return undefined;
}

export function DentistsPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { tab } = useSearch({ from: '/_app/dentists' });
  const tabFilter = tab ?? DEFAULT_TAB_FILTER;
  const [search, setSearch] = useState('');
  const [sorting, setSorting] = useState<SortingState>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const { hasPermission } = usePermissions();
  const canReadDentists = hasPermission(PERMISSIONS.DENTISTS_READ);
  const prevTabRef = useRef(tab);

  useEffect(() => {
    if (prevTabRef.current === tab) {
      return;
    }
    prevTabRef.current = tab;
    setPage(1);
  }, [tab]);

  const sortingParams = getSortingParams<DentistSortField>(
    sorting,
    dentistSortFieldMap
  );

  const buildDentistsQueryParams = useCallback(
    (
      tabValue: DentistTabFilter,
      pageValue: number
    ): NonNullable<GetDentistsQueryParams> => {
      const hasCommission = getHasCommissionParam(tabValue);
      return {
        page: pageValue,
        limit: pageSize,
        ...(search ? { search } : {}),
        ...(hasCommission ? { hasCommission } : {}),
        ...(sortingParams.sortBy
          ? { sortBy: sortingParams.sortBy, sortOrder: sortingParams.sortOrder }
          : {})
      };
    },
    [pageSize, search, sortingParams.sortBy, sortingParams.sortOrder]
  );

  const queryParams = buildDentistsQueryParams(tabFilter, page);

  const dentistsQuery = api.dentists.hooks.useGetDentists(
    buildQueryParams(queryParams),
    { enabled: canReadDentists }
  );
  const dentistsData = dentistsQuery.data;

  const staffQuery = api.clinics.hooks.useListClinicStaff(undefined, {
    enabled: canReadDentists
  });

  useEffect(() => {
    if (tab) {
      return;
    }
    navigate({
      to: '/dentists',
      search: (prev) => ({ ...prev, tab: DEFAULT_TAB_FILTER }),
      replace: true
    });
  }, [navigate, tab]);

  const handleTabFilterChange = useCallback(
    (value: DentistTabFilter) => {
      navigate({
        to: '/dentists',
        search: (prev) => ({ ...prev, tab: value })
      });
    },
    [navigate]
  );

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
    async (value: DentistTabFilter) => {
      if (!canReadDentists) {
        return;
      }
      await queryClient.ensureQueryData(
        api.dentists.queryOptions.list(
          buildQueryParams(buildDentistsQueryParams(value, 1))
        )
      );
    },
    [buildDentistsQueryParams, canReadDentists, queryClient]
  );

  const dentists = useDentists({
    dentistsData:
      dentistsData ?? createEmptyPaginatedResponse({ limit: pageSize }),
    membersData: staffQuery.data?.members ?? [],
    isFetching: dentistsQuery.isFetching,
    onSearchChange: handleSearchChange,
    onSortingChange: handleSortingChange,
    initialSorting: sorting,
    tabFilter,
    onTabFilterChange: handleTabFilterChange,
    serverPagination: {
      page,
      pageSize,
      total: dentistsData?.meta?.total,
      onPageChange: handlePageChange,
      onPageSizeChange: handlePageSizeChange
    }
  });

  return (
    <PageLayout>
      <DentistsTable dentists={dentists} onTabPrefetch={prefetchTabData} />
    </PageLayout>
  );
}
