import { useCallback, useEffect, useRef, useState } from 'react';

import { useQueryClient } from '@tanstack/react-query';
import { useNavigate, useSearch } from '@tanstack/react-router';
import type { SortingState } from '@tanstack/react-table';

import { api } from '@/api';
import { createEmptyPaginatedResponse } from '@/api/common';
import type { GetTreatmentsQueryParams } from '@/api/treatments';
import { PageLayout } from '@/components/common/page-layout';
import { TreatmentsTable } from '@/components/pages/_app/treatments';
import { PERMISSIONS } from '@/constants/core/permissions';
import {
  buildQueryParams,
  getSortingParams,
  usePermissions
} from '@/hooks/common';
import { useTreatments } from '@/hooks/pages/_app/treatments';
import type { TreatmentTabFilter } from '@/schemas/routes/_app/treatments';

const DEFAULT_TAB_FILTER: TreatmentTabFilter = 'all';
const DEFAULT_PAGE_SIZE = 10;

const treatmentSortFieldMap = {
  name: 'name',
  price: 'price',
  status: 'isActive'
} as const;

type TreatmentSortField = 'createdAt' | 'name' | 'price' | 'isActive';

function getIsActiveFilter(tab: TreatmentTabFilter): boolean | undefined {
  if (tab === 'active') {
    return true;
  }
  if (tab === 'inactive') {
    return false;
  }
  return undefined;
}

export function TreatmentsPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { tab } = useSearch({ from: '/_app/treatments' });
  const tabFilter = tab ?? DEFAULT_TAB_FILTER;
  const [search, setSearch] = useState('');
  const [sorting, setSorting] = useState<SortingState>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const { hasAnyPermission } = usePermissions();
  const canReadTreatments = hasAnyPermission([PERMISSIONS.MY_VISITS_READ, PERMISSIONS.OTHER_VISITS_READ]);
  const prevTabRef = useRef(tab);

  useEffect(() => {
    if (prevTabRef.current === tab) {
      return;
    }
    prevTabRef.current = tab;
    setPage(1);
  }, [tab]);

  const sortingParams = getSortingParams<TreatmentSortField>(
    sorting,
    treatmentSortFieldMap
  );

  const buildTreatmentsQueryParams = useCallback(
    (
      tabValue: TreatmentTabFilter,
      pageValue: number
    ): NonNullable<GetTreatmentsQueryParams> => {
      const isActive = getIsActiveFilter(tabValue);
      return {
        page: pageValue,
        limit: pageSize,
        ...(search ? { search } : {}),
        ...(typeof isActive === 'boolean' ? { isActive } : {}),
        ...(sortingParams.sortBy
          ? { sortBy: sortingParams.sortBy, sortOrder: sortingParams.sortOrder }
          : {})
      };
    },
    [pageSize, search, sortingParams.sortBy, sortingParams.sortOrder]
  );

  const treatmentsQuery = api.treatments.hooks.useGetTreatments(
    buildQueryParams(buildTreatmentsQueryParams(tabFilter, page)),
    { enabled: canReadTreatments }
  );
  const treatmentsData = treatmentsQuery.data;

  useEffect(() => {
    if (tab) {
      return;
    }
    navigate({
      to: '/treatments',
      search: (prev) => ({ ...prev, tab: DEFAULT_TAB_FILTER }),
      replace: true
    });
  }, [navigate, tab]);

  const handleTabFilterChange = useCallback(
    (value: TreatmentTabFilter) => {
      navigate({
        to: '/treatments',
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
    async (value: TreatmentTabFilter) => {
      if (!canReadTreatments) {
        return;
      }

      await queryClient.ensureQueryData(
        api.treatments.queryOptions.list(
          buildQueryParams(buildTreatmentsQueryParams(value, 1))
        )
      );
    },
    [buildTreatmentsQueryParams, canReadTreatments, queryClient]
  );

  const treatments = useTreatments({
    treatmentsData:
      treatmentsData ?? createEmptyPaginatedResponse({ limit: pageSize }),
    isFetching: treatmentsQuery.isFetching,
    onSearchChange: handleSearchChange,
    onSortingChange: handleSortingChange,
    initialSorting: sorting,
    tabFilter,
    onTabFilterChange: handleTabFilterChange,
    serverPagination: {
      page,
      pageSize,
      total: treatmentsData?.meta?.total,
      onPageChange: handlePageChange,
      onPageSizeChange: handlePageSizeChange
    }
  });

  return (
    <PageLayout>
      <TreatmentsTable
        treatments={treatments}
        onTabPrefetch={prefetchTabData}
      />
    </PageLayout>
  );
}
