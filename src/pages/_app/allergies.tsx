import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '@/api';
import type {
  AllergySortBy,
  GetAllergiesQueryParams
} from '@/api/allergies/types';
import type { AllergyTabFilter } from '@/schemas/routes/_app/allergies';
import { keepPreviousData, useQueryClient } from '@tanstack/react-query';
import { getRouteApi, useNavigate, useSearch } from '@tanstack/react-router';
import { AllergiesTable } from '@/components/pages/_app/allergies/allergies-table';
import { PERMISSIONS } from '@/constants/core/permissions';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import { useServerSort } from '@/hooks/common/sorting';
import { usePermissions } from '@/hooks/common/use-permissions';
import { useServerAdvancedFilters } from '@/hooks/common/use-server-advanced-filters';
import { useAllergies } from '@/hooks/pages/_app/allergies';
import { useAllergyFilterFields } from '@/hooks/pages/_app/allergies/filter-fields';

const COLUMN_SORT_MAPPING: ColumnSortMapping<AllergySortBy> = {
  name: 'name',
  dangerLevel: 'dangerLevel'
};

const DEFAULT_TAB_FILTER: AllergyTabFilter = 'all';
const routeApi = getRouteApi('/_app/allergies');

function buildAllergiesQueryParams(
  tabValue: AllergyTabFilter | undefined,
  search: string | undefined,
  filter: string | undefined
): GetAllergiesQueryParams {
  const params: GetAllergiesQueryParams = {};
  if (tabValue && tabValue !== 'all') {
    params.dangerLevel = tabValue;
  }
  if (search) {
    params.search = search;
  }
  if (filter) {
    params.filter = filter;
  }

  return params;
}

export function AllergiesPage() {
  const loaderData = routeApi.useLoaderData();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { tab, filters, editId, highlightId } = useSearch({
    from: '/_app/allergies'
  });
  const tabFilter = tab ?? DEFAULT_TAB_FILTER;
  const [search, setSearch] = useState('');
  const { hasPermission } = usePermissions();
  const canReadAllergies = hasPermission(PERMISSIONS.ALLERGIES_READ);
  const prevTabRef = useRef(tab);
  const allergyFilterFields = useAllergyFilterFields();
  const serverSort = useServerSort(COLUMN_SORT_MAPPING);

  const handleFiltersChange = useCallback(
    (encoded: string | undefined) => {
      navigate({
        from: '/allergies',
        to: '/allergies',
        search: (prev) => ({ ...prev, filters: encoded }),
        replace: true
      });
    },
    [navigate]
  );

  const serverFilters = useServerAdvancedFilters({
    fields: allergyFilterFields,
    feature: 'allergies',
    initialFilterParam: filters,
    onFiltersChange: handleFiltersChange
  });

  useEffect(() => {
    if (prevTabRef.current === tab) {
      return;
    }
    prevTabRef.current = tab;
  }, [tab]);

  const queryParams = useMemo(() => {
    const params = buildAllergiesQueryParams(
      tabFilter,
      search || undefined,
      serverFilters.serializedFilter
    );
    if (serverSort.sortParams.sortBy) {
      params.sortBy = serverSort.sortParams.sortBy;
      params.sortOrder = serverSort.sortParams.sortOrder;
    }

    return Object.keys(params).length > 0 ? params : undefined;
  }, [
    tabFilter,
    search,
    serverFilters.serializedFilter,
    serverSort.sortParams
  ]);

  const allergiesQuery = api.allergies.hooks.useGetAllergies(queryParams, {
    enabled: canReadAllergies,
    placeholderData: keepPreviousData
  });

  const handleTabFilterChange = useCallback(
    (value: AllergyTabFilter) => {
      navigate({
        to: '/allergies',
        search: (prev) => ({
          ...prev,
          tab: value === DEFAULT_TAB_FILTER ? undefined : value
        })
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
        api.allergies.queryOptions.list(
          buildAllergiesQueryParams(value, undefined, undefined)
        )
      );
    },
    [canReadAllergies, queryClient]
  );

  const allergies = useAllergies({
    allergiesData: allergiesQuery.data?.data ?? [],
    isLoading: allergiesQuery.isLoading,
    isFetching: allergiesQuery.isFetching,
    tabFilter,
    onTabFilterChange: handleTabFilterChange
  });

  const editIdConsumedRef = useRef<string | null>(null);
  useEffect(() => {
    if (!editId || editIdConsumedRef.current === editId) return;
    if (!allergiesQuery.data?.data) return;
    editIdConsumedRef.current = editId;
    const allergy = allergiesQuery.data.data.find((a) => a.id === editId);
    if (allergy) {
      allergies.allergyDialog.openEditDialog({
        id: allergy.id,
        name: allergy.name,
        description: allergy.description,
        dangerLevel: allergy.dangerLevel
      });
    }
    navigate({
      to: '/allergies',
      search: { tab, filters, editId: undefined },
      replace: true
    });
  }, [
    editId,
    allergiesQuery.data,
    allergies.allergyDialog,
    navigate,
    tab,
    filters
  ]);

  const handleHighlightHandled = useCallback(() => {
    navigate({
      to: '/allergies',
      search: {
        tab,
        filters,
        editId: undefined,
        highlightId: undefined
      },
      replace: true
    });
  }, [editId, filters, navigate, tab]);

  return (
    <AllergiesTable
      allergies={allergies}
      onTabPrefetch={prefetchTabData}
      advancedFilters={serverFilters.advancedFilters}
      onSearchChange={setSearch}
      highlightedRowId={highlightId}
      onHighlightHandled={handleHighlightHandled}
      serverSort={serverSort}
      showInitialSkeleton={loaderData.showInitialSkeleton}
    />
  );
}
