import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '@/api';
import { createEmptyPaginatedResponse } from '@/api/common/api-helpers';
import type { GetTreatmentsQueryParams } from '@/api/treatments/types';
import type { TreatmentTabFilter } from '@/schemas/routes/_app/treatments';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { TreatmentsTable } from '@/components/pages/_app/treatments/treatments-table';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/use-permissions';
import { useServerAdvancedFilters } from '@/hooks/common/use-server-advanced-filters';
import { useTreatments } from '@/hooks/pages/_app/treatments';
import { useTreatmentFilterFields } from '@/hooks/pages/_app/treatments/filter-fields';

const DEFAULT_TAB_FILTER: TreatmentTabFilter = 'all';

function buildTreatmentsQueryParams(
  tab: string,
  search: string | undefined,
  filter: string | undefined
): GetTreatmentsQueryParams | undefined {
  const params: GetTreatmentsQueryParams = {};
  let hasParams = false;

  if (tab === 'active') {
    params.isActive = true;
    hasParams = true;
  }
  if (tab === 'inactive') {
    params.isActive = false;
    hasParams = true;
  }
  if (search) {
    params.search = search;
    hasParams = true;
  }
  if (filter) {
    params.filter = filter;
    hasParams = true;
  }

  return hasParams ? params : undefined;
}

export function TreatmentsPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { tab, filters } = useSearch({ from: '/_app/treatments' });
  const tabFilter = tab ?? DEFAULT_TAB_FILTER;
  const { hasAnyPermission } = usePermissions();
  const canReadTreatments = hasAnyPermission([
    PERMISSIONS.MY_VISITS_READ,
    PERMISSIONS.OTHER_VISITS_READ
  ]);
  const [search, setSearch] = useState<string>('');
  const treatmentFilterFields = useTreatmentFilterFields();

  const handleFiltersChange = useCallback(
    (encoded: string | undefined) => {
      navigate({
        from: '/treatments',
        to: '/treatments',
        search: (prev) => ({ ...prev, filters: encoded }),
        replace: true
      });
    },
    [navigate]
  );

  const serverFilters = useServerAdvancedFilters({
    fields: treatmentFilterFields,
    feature: 'treatments',
    initialFilterParam: filters,
    onFiltersChange: handleFiltersChange
  });

  const queryParams = useMemo(
    () =>
      buildTreatmentsQueryParams(
        tabFilter,
        search || undefined,
        serverFilters.serializedFilter
      ),
    [tabFilter, search, serverFilters.serializedFilter]
  );

  const treatmentsQuery = api.treatments.hooks.useGetTreatments(queryParams, {
    enabled: canReadTreatments
  });

  useEffect(() => {
    if (tab) return;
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

  const prefetchTabData = useCallback(
    async (value: TreatmentTabFilter) => {
      if (!canReadTreatments) return;
      await queryClient.ensureQueryData(
        api.treatments.queryOptions.list(
          buildTreatmentsQueryParams(value, undefined, undefined)
        )
      );
    },
    [canReadTreatments, queryClient]
  );

  const treatments = useTreatments({
    treatmentsData: treatmentsQuery.data ?? createEmptyPaginatedResponse(),
    isFetching: treatmentsQuery.isFetching,
    tabFilter,
    onTabFilterChange: handleTabFilterChange
  });

  return (
    <TreatmentsTable
      treatments={treatments}
      advancedFilters={serverFilters.advancedFilters}
      onSearchChange={setSearch}
      onTabPrefetch={prefetchTabData}
    />
  );
}
