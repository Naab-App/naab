import { useCallback, useEffect } from 'react';
import { api } from '@/api';
import { createEmptyPaginatedResponse } from '@/api/common/api-helpers';
import type { TreatmentTabFilter } from '@/schemas/routes/_app/treatments';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { TreatmentsTable } from '@/components/pages/_app/treatments/treatments-table';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/use-permissions';
import { useTreatments } from '@/hooks/pages/_app/treatments';

const DEFAULT_TAB_FILTER: TreatmentTabFilter = 'all';

export function TreatmentsPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { tab } = useSearch({ from: '/_app/treatments' });
  const tabFilter = tab ?? DEFAULT_TAB_FILTER;
  const { hasAnyPermission } = usePermissions();
  const canReadTreatments = hasAnyPermission([
    PERMISSIONS.MY_VISITS_READ,
    PERMISSIONS.OTHER_VISITS_READ
  ]);

  const treatmentsQuery = api.treatments.hooks.useGetTreatments(undefined, {
    enabled: canReadTreatments
  });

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

  const prefetchTabData = async () => {
    if (!canReadTreatments) {
      return;
    }
    await queryClient.ensureQueryData(
      api.treatments.queryOptions.list(undefined)
    );
  };

  const treatments = useTreatments({
    treatmentsData:
      treatmentsQuery.data ?? createEmptyPaginatedResponse(),
    isFetching: treatmentsQuery.isFetching,
    tabFilter,
    onTabFilterChange: handleTabFilterChange
  });

  return (
    <TreatmentsTable treatments={treatments} onTabPrefetch={prefetchTabData} />
  );
}
