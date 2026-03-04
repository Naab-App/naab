import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '@/api';
import type { GetFamiliesQueryParams } from '@/api/families/types';
import type { FamilyTabFilter } from '@/schemas/routes/_app/families';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { FamiliesTable } from '@/components/pages/_app/families/families-table';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/use-permissions';
import { useServerAdvancedFilters } from '@/hooks/common/use-server-advanced-filters';
import { useFamilies } from '@/hooks/pages/_app/families';
import { useFamilyFilterFields } from '@/hooks/pages/_app/families/filter-fields';

const DEFAULT_TAB_FILTER: FamilyTabFilter = 'all';

function buildFamiliesQueryParams(
  _tabValue: FamilyTabFilter | undefined,
  search: string | undefined,
  filter: string | undefined
): GetFamiliesQueryParams | undefined {
  const params: GetFamiliesQueryParams = {};
  if (search) {
    params.search = search;
  }
  if (filter) {
    params.filter = filter;
  }

  return Object.keys(params).length > 0 ? params : undefined;
}

export function FamiliesPage() {
  const navigate = useNavigate();
  const { tab, filters } = useSearch({ from: '/_app/families' });
  const tabFilter = tab ?? DEFAULT_TAB_FILTER;
  const [search, setSearch] = useState('');
  const { hasPermission } = usePermissions();
  const canReadFamilies = hasPermission(PERMISSIONS.FAMILIES_READ);
  const familyFilterFields = useFamilyFilterFields();

  const handleFiltersChange = useCallback(
    (encoded: string | undefined) => {
      navigate({
        from: '/families',
        to: '/families',
        search: (prev) => ({ ...prev, filters: encoded }),
        replace: true
      });
    },
    [navigate]
  );

  const serverFilters = useServerAdvancedFilters({
    fields: familyFilterFields,
    feature: 'families',
    initialFilterParam: filters,
    onFiltersChange: handleFiltersChange
  });

  const queryParams = useMemo(
    () =>
      buildFamiliesQueryParams(
        tabFilter,
        search || undefined,
        serverFilters.serializedFilter
      ),
    [tabFilter, search, serverFilters.serializedFilter]
  );

  const familiesQuery = api.families.hooks.useGetFamilies(queryParams, {
    enabled: canReadFamilies
  });

  useEffect(() => {
    if (tab) {
      return;
    }
    navigate({
      to: '/families',
      search: (prev) => ({ ...prev, tab: DEFAULT_TAB_FILTER }),
      replace: true
    });
  }, [navigate, tab]);

  const handleTabFilterChange = useCallback(
    (value: FamilyTabFilter) => {
      navigate({
        to: '/families',
        search: (prev) => ({ ...prev, tab: value })
      });
    },
    [navigate]
  );

  const families = useFamilies({
    familiesData: familiesQuery.data?.data ?? [],
    isFetching: familiesQuery.isFetching,
    tabFilter,
    onTabFilterChange: handleTabFilterChange
  });

  return (
    <FamiliesTable
      families={families}
      advancedFilters={serverFilters.advancedFilters}
      onSearchChange={setSearch}
    />
  );
}
