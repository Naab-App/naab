import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '@/api';
import type { GetAllergiesQueryParams } from '@/api/allergies/types';
import type { AllergyTabFilter } from '@/schemas/routes/_app/allergies';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { AllergiesTable } from '@/components/pages/_app/allergies/allergies-table';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/use-permissions';
import { useAllergies } from '@/hooks/pages/_app/allergies';

const DEFAULT_TAB_FILTER: AllergyTabFilter = 'all';

function buildAllergiesQueryParams(
  tabValue: AllergyTabFilter | undefined
): GetAllergiesQueryParams | undefined {
  if (!tabValue || tabValue === 'all') {
    return undefined;
  }

  return { dangerLevel: tabValue };
}

export function AllergiesPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { tab } = useSearch({ from: '/_app/allergies' });
  const tabFilter = tab ?? DEFAULT_TAB_FILTER;
  const [search, setSearch] = useState('');
  const { hasPermission } = usePermissions();
  const canReadAllergies = hasPermission(PERMISSIONS.ALLERGIES_READ);
  const prevTabRef = useRef(tab);

  useEffect(() => {
    if (prevTabRef.current === tab) {
      return;
    }
    prevTabRef.current = tab;
  }, [tab]);

  const queryParams = buildAllergiesQueryParams(tabFilter);

  const allergiesQuery = api.allergies.hooks.useGetAllergies(queryParams, {
    enabled: canReadAllergies
  });

  useEffect(() => {
    if (tab) {
      return;
    }
    navigate({
      to: '/allergies',
      search: (prev) => ({ ...prev, tab: DEFAULT_TAB_FILTER }),
      replace: true
    });
  }, [navigate, tab]);

  const handleTabFilterChange = useCallback(
    (value: AllergyTabFilter) => {
      navigate({
        to: '/allergies',
        search: (prev) => ({ ...prev, tab: value })
      });
    },
    [navigate]
  );

  const prefetchTabData = useCallback(
    async (value: AllergyTabFilter) => {
      if (!canReadAllergies) {
        return;
      }
      await queryClient.ensureQueryData(
        api.allergies.queryOptions.list(buildAllergiesQueryParams(value))
      );
    },
    [canReadAllergies, queryClient]
  );

  const handleSearchChange = useCallback((value: string) => {
    setSearch(value);
  }, []);

  const allergies = useAllergies({
    allergiesData: allergiesQuery.data?.data ?? [],
    isFetching: allergiesQuery.isFetching,
    onSearchChange: handleSearchChange,
    search,
    tabFilter,
    onTabFilterChange: handleTabFilterChange
  });

  return (
    <AllergiesTable allergies={allergies} onTabPrefetch={prefetchTabData} />
  );
}
