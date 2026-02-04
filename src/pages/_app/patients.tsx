import { useCallback, useState } from 'react';

import { useSearch } from '@tanstack/react-router';
import type { SortingState } from '@tanstack/react-table';

import { api } from '@/api';
import { createEmptyPaginatedResponse } from '@/api/common';
import type { GetPatientsQueryParams } from '@/api/patients';
import { PageLayout } from '@/components/common/page-layout';
import { PatientsTable } from '@/components/pages/_app/patients';
import { PERMISSIONS } from '@/constants/core/permissions';
import {
  buildQueryParams,
  getSortingParams,
  usePermissions
} from '@/hooks/common';
import { usePatients } from '@/hooks/pages/_app/patients';

const patientSortFieldMap = {
  name: 'firstName',
  phone: 'phone',
  totalPaid: 'totalPaid',
  totalUnpaid: 'totalUnpaid',
  status: 'status'
} as const;

type PatientSortField =
  | 'createdAt'
  | 'firstName'
  | 'lastName'
  | 'phone'
  | 'totalPaid'
  | 'totalUnpaid'
  | 'status';

const DEFAULT_PAGE_SIZE = 10;

export function PatientsPage() {
  const [search, setSearch] = useState('');
  const [sorting, setSorting] = useState<SortingState>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const { tab } = useSearch({ from: '/_app/patients' });
  const { hasPermission } = usePermissions();
  const canReadPatients = hasPermission(PERMISSIONS.PATIENTS_READ);

  const sortingParams = getSortingParams<PatientSortField>(
    sorting,
    patientSortFieldMap
  );

  const isActiveFilter =
    tab === 'active' ? true : tab === 'inactive' ? false : undefined;

  const queryParams: GetPatientsQueryParams = {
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

  const patients = usePatients({
    patientsData: patientsData ?? createEmptyPaginatedResponse({ limit: pageSize }),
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

  return (
    <PageLayout>
      <PatientsTable patients={patients} />
    </PageLayout>
  );
}
