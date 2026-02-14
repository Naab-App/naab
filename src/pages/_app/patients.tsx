import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '@/api';
import { createEmptyPaginatedResponse } from '@/api/common/api-helpers';
import type { GetPatientsQueryParams } from '@/api/patients/types';
import type { PatientsSearch } from '@/schemas/routes/_app/patients';
import { useQueryClient } from '@tanstack/react-query';
import { useSearch } from '@tanstack/react-router';
import type { SortingState } from '@tanstack/react-table';
import { PatientsTable } from '@/components/pages/_app/patients/patients-table/patients-table';
import { PERMISSIONS } from '@/constants/core/permissions';
import { buildQueryParams, getSortingParams } from '@/hooks/common/sorting';
import { usePermissions } from '@/hooks/common/use-permissions';
import { usePatients } from '@/hooks/pages/_app/patients';

const patientSortFieldMap = {
  name: 'firstName',
  phone: 'phone',
  totalAmount: 'totalInvoiced',
  totalPaid: 'totalPaid',
  totalUnpaid: 'totalUnpaid',
  status: 'status'
} as const;

type PatientSortField =
  | 'createdAt'
  | 'firstName'
  | 'lastName'
  | 'phone'
  | 'totalInvoiced'
  | 'totalPaid'
  | 'totalUnpaid'
  | 'status';

const DEFAULT_PAGE_SIZE = 10;

export function PatientsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [sorting, setSorting] = useState<SortingState>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const { tab } = useSearch({ from: '/_app/patients' });
  const { hasPermission } = usePermissions();
  const canReadPatients = hasPermission(PERMISSIONS.PATIENTS_READ);
  const prevTabRef = useRef(tab);

  useEffect(() => {
    if (prevTabRef.current === tab) {
      return;
    }
    prevTabRef.current = tab;
    setPage(1);
  }, [tab]);

  const sortingParams = getSortingParams<PatientSortField>(
    sorting,
    patientSortFieldMap
  );

  const buildPatientsQueryParams = useCallback(
    (
      tabValue: PatientsSearch['tab'],
      pageValue: number
    ): GetPatientsQueryParams => {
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

  const queryParams = buildPatientsQueryParams(tab, page);

  const patientsQuery = api.patients.hooks.useGetPatients(
    buildQueryParams(queryParams),
    { enabled: canReadPatients }
  );
  const patientsData = patientsQuery.data;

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
    async (value: NonNullable<PatientsSearch['tab']>) => {
      if (!canReadPatients) {
        return;
      }
      await queryClient.ensureQueryData(
        api.patients.queryOptions.list(
          buildQueryParams(buildPatientsQueryParams(value, 1))
        )
      );
    },
    [buildPatientsQueryParams, canReadPatients, queryClient]
  );

  const patients = usePatients({
    patientsData:
      patientsData ?? createEmptyPaginatedResponse({ limit: pageSize }),
    isFetching: patientsQuery.isFetching,
    onSearchChange: handleSearchChange,
    onSortingChange: handleSortingChange,
    initialSorting: sorting,
    serverPagination: {
      page,
      pageSize,
      total: patientsData?.meta?.total,
      onPageChange: handlePageChange,
      onPageSizeChange: handlePageSizeChange
    }
  });

  return <PatientsTable patients={patients} onTabPrefetch={prefetchTabData} />;
}
