import { useState } from 'react';

import { api } from '@/api';
import { createEmptyPaginatedResponse } from '@/api/common';
import type { GetPatientsQueryParams } from '@/api/patients';
import { PERMISSIONS } from '@/constants/core/permissions';
import type { SortingState } from '@tanstack/react-table';

import { PageLayout } from '@/components/common/page-layout';
import { PatientsTable } from '@/components/pages/_app/patients';
import { buildQueryParams, getSortingParams, usePermissions } from '@/hooks/common';
import { usePatients } from '@/hooks/pages/_app/patients';

const patientSortFieldMap = {
  name: 'firstName',
  phone: 'phone',
  totalPaid: 'totalPaid',
  totalUnpaid: 'totalUnpaid'
} as const;

type PatientSortField =
  | 'createdAt'
  | 'firstName'
  | 'lastName'
  | 'phone'
  | 'totalPaid'
  | 'totalUnpaid';

export function PatientsPage() {
  const [search, setSearch] = useState('');
  const [sorting, setSorting] = useState<SortingState>([]);
  const { hasPermission } = usePermissions();
  const canReadPatients = hasPermission(PERMISSIONS.PATIENTS_READ);

  const sortingParams = getSortingParams<PatientSortField>(
    sorting,
    patientSortFieldMap
  );

  const queryParams: GetPatientsQueryParams = {
    ...(search ? { search } : {}),
    ...(sortingParams.sortBy
      ? { sortBy: sortingParams.sortBy, sortOrder: sortingParams.sortOrder }
      : {})
  };

  const { data: patientsData } = api.patients.hooks.useGetPatients(
    buildQueryParams(queryParams),
    { enabled: canReadPatients }
  );

  const patients = usePatients({
    patientsData: patientsData ?? createEmptyPaginatedResponse({ limit: 100 }),
    onSearchChange: setSearch,
    onSortingChange: setSorting,
    initialSorting: sorting
  });

  return (
    <PageLayout>
      <PatientsTable patients={patients} />
    </PageLayout>
  );
}
