import { useCallback, useMemo, useState } from 'react';
import { api } from '@/api';
import { createEmptyPaginatedResponse } from '@/api/common/api-helpers';
import type { GetPatientsQueryParams } from '@/api/patients/types';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { PatientsTable } from '@/components/pages/_app/patients/patients-table/patients-table';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/use-permissions';
import { useServerAdvancedFilters } from '@/hooks/common/use-server-advanced-filters';
import { usePatients } from '@/hooks/pages/_app/patients';
import { usePatientFilterFields } from '@/hooks/pages/_app/patients/filter-fields';

function buildPatientsQueryParams(
  tab: string,
  search: string | undefined,
  filter: string | undefined
): GetPatientsQueryParams {
  const params: GetPatientsQueryParams = {};
  if (tab === 'active') params.isActive = true;
  if (tab === 'inactive') params.isActive = false;
  if (search) params.search = search;
  if (filter) params.filter = filter;

  return params;
}

export function PatientsPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { hasPermission } = usePermissions();
  const canReadPatients = hasPermission(PERMISSIONS.PATIENTS_READ);
  const { tab, filters } = useSearch({ from: '/_app/patients' });
  const tabFilter = tab ?? 'all';
  const [search, setSearch] = useState<string>('');
  const patientFilterFields = usePatientFilterFields();

  const handleFiltersChange = useCallback(
    (encoded: string | undefined) => {
      navigate({
        from: '/patients',
        to: '/patients',
        search: (prev) => ({ ...prev, filters: encoded }),
        replace: true
      });
    },
    [navigate]
  );

  const serverFilters = useServerAdvancedFilters({
    fields: patientFilterFields,
    feature: 'patients',
    initialFilterParam: filters,
    onFiltersChange: handleFiltersChange
  });

  const queryParams = useMemo(
    () =>
      buildPatientsQueryParams(
        tabFilter,
        search || undefined,
        serverFilters.serializedFilter
      ),
    [tabFilter, search, serverFilters.serializedFilter]
  );

  const patientsQuery = api.patients.hooks.useGetPatients(queryParams, {
    enabled: canReadPatients
  });

  const patients = usePatients({
    patientsData: patientsQuery.data ?? createEmptyPaginatedResponse(),
    isFetching: patientsQuery.isFetching
  });

  const prefetchTabData = useCallback(
    async (value: string) => {
      if (!canReadPatients) return;
      await queryClient.ensureQueryData(
        api.patients.queryOptions.list(
          buildPatientsQueryParams(value, undefined, undefined)
        )
      );
    },
    [canReadPatients, queryClient]
  );

  return (
    <PatientsTable
      patients={patients}
      onTabPrefetch={prefetchTabData}
      advancedFilters={serverFilters.advancedFilters}
      onSearchChange={setSearch}
    />
  );
}
