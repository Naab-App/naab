import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { AllergySortBy, GetAllergiesQueryParams } from '@/lib/convex/api';
import { api as convexApi } from '@/lib/convex/api';
import type { AllergyTabFilter } from '@/schemas/routes/_app/allergies';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { useQuery } from 'convex/react';
import { useServerAdvancedFilters } from '@/hooks/common/server-advanced-filters';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import { useServerSort } from '@/hooks/common/sorting';
import { useAllergies } from '@/hooks/pages/_app/allergies';
import { useAllergyFilterFields } from '@/hooks/pages/_app/allergies/filter-fields';

const COLUMN_SORT_MAPPING: ColumnSortMapping<AllergySortBy> = {
  name: 'name',
  dangerLevel: 'dangerLevel',
  description: 'description'
};

const DEFAULT_TAB_FILTER: AllergyTabFilter = 'all';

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

export type UseAllergiesPageReturn = ReturnType<typeof useAllergiesPage>;

export function useAllergiesPage() {
  const navigate = useNavigate();
  const { tab, filters, editId, highlightId } = useSearch({
    from: '/_app/allergies'
  });
  const tabFilter = tab ?? DEFAULT_TAB_FILTER;
  const [search, setSearch] = useState('');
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

  const activeClinic = useQuery(convexApi.clinics.getActive, {});
  const allergiesData = useQuery(
    convexApi.allergies.list,
    activeClinic
      ? {
          clinicId: activeClinic.id,
          ...(queryParams?.dangerLevel
            ? { dangerLevel: queryParams.dangerLevel }
            : {}),
          ...(queryParams?.filter ? { filter: queryParams.filter } : {}),
          ...(queryParams?.search ? { search: queryParams.search } : {}),
          ...(queryParams?.sortBy ? { sortBy: queryParams.sortBy } : {}),
          ...(queryParams?.sortOrder
            ? { sortOrder: queryParams.sortOrder }
            : {})
        }
      : 'skip'
  );
  const isAllergiesLoading =
    activeClinic === undefined || allergiesData === undefined;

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

  const prefetchTabData = useCallback(async (value: AllergyTabFilter) => {
    void value;
  }, []);

  const allergies = useAllergies({
    allergiesData: allergiesData?.data ?? [],
    isLoading: isAllergiesLoading,
    isFetching: isAllergiesLoading,
    tabFilter,
    onTabFilterChange: handleTabFilterChange
  });

  const editIdConsumedRef = useRef<string | null>(null);
  useEffect(() => {
    if (!editId || editIdConsumedRef.current === editId) return;
    if (!allergiesData?.data) return;
    editIdConsumedRef.current = editId;
    const allergy = allergiesData.data.find((a) => a.id === editId);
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
  }, [editId, allergiesData, allergies.allergyDialog, navigate, tab, filters]);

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
  }, [filters, navigate, tab]);

  return {
    allergies,
    onTabPrefetch: prefetchTabData,
    advancedFilters: serverFilters.advancedFilters,
    onSearchChange: setSearch,
    highlightedRowId: highlightId,
    onHighlightHandled: handleHighlightHandled,
    serverSort
  };
}
