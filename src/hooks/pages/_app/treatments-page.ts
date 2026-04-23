import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  GetTreatmentsQueryParams,
  TreatmentSortBy
} from '@/lib/convex/api';
import { api as convexApi } from '@/lib/convex/api';
import type { TreatmentTabFilter } from '@/schemas/routes/_app/treatments';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { useQuery } from 'convex/react';
import { useResolvedPaginatedQueryData } from '@/hooks/common/resolved-paginated-query-data';
import { useServerAdvancedFilters } from '@/hooks/common/server-advanced-filters';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import { useServerSort } from '@/hooks/common/sorting';
import { useTreatments } from '@/hooks/pages/_app/treatments';
import { useTreatmentFilterFields } from '@/hooks/pages/_app/treatments/filter-fields';

const COLUMN_SORT_MAPPING: ColumnSortMapping<TreatmentSortBy> = {
  name: 'name',
  price: 'price',
  color: 'color',
  status: 'isActive'
};

const DEFAULT_TAB_FILTER: TreatmentTabFilter = 'all';

function buildTreatmentsQueryParams(
  tab: string,
  search: string | undefined,
  filter: string | undefined
): GetTreatmentsQueryParams {
  const params: GetTreatmentsQueryParams = {};
  if (tab === 'active') params.isActive = true;
  if (tab === 'inactive') params.isActive = false;
  if (search) params.search = search;
  if (filter) params.filter = filter;

  return params;
}

export type UseTreatmentsPageReturn = ReturnType<typeof useTreatmentsPage>;

export function useTreatmentsPage() {
  const navigate = useNavigate();
  const { tab, filters, editId, highlightId } = useSearch({
    from: '/_app/treatments'
  });
  const tabFilter = tab ?? DEFAULT_TAB_FILTER;
  const [search, setSearch] = useState<string>('');
  const treatmentFilterFields = useTreatmentFilterFields();
  const serverSort = useServerSort(COLUMN_SORT_MAPPING);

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

  const queryParams = useMemo(() => {
    const params = buildTreatmentsQueryParams(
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

  const treatmentsData = useQuery(
    convexApi.treatments.listPage,
    queryParams ?? {}
  );
  const isTreatmentsLoading = treatmentsData === undefined;

  const resolvedTreatmentsData = useResolvedPaginatedQueryData(
    treatmentsData,
    isTreatmentsLoading,
    true
  );

  const handleTabFilterChange = useCallback(
    (value: TreatmentTabFilter) => {
      navigate({
        to: '/treatments',
        search: (prev) => ({
          ...prev,
          tab: value === DEFAULT_TAB_FILTER ? undefined : value
        })
      });
    },
    [navigate]
  );

  const prefetchTabData = useCallback(async (value: TreatmentTabFilter) => {
    void value;
  }, []);

  const treatments = useTreatments({
    treatmentsData: resolvedTreatmentsData,
    isLoading: isTreatmentsLoading,
    isFetching: isTreatmentsLoading,
    tabFilter,
    onTabFilterChange: handleTabFilterChange
  });

  const editIdConsumedRef = useRef<string | null>(null);
  useEffect(() => {
    if (!editId || editIdConsumedRef.current === editId) return;
    const treatmentRows = resolvedTreatmentsData.data;
    if (!treatmentRows?.length) return;
    editIdConsumedRef.current = editId;
    const treatment = treatmentRows.find((t) => t.id === editId);
    if (treatment) {
      treatments.treatmentDialog.openEditDialog({
        id: treatment.id,
        name: treatment.name,
        price: Number(treatment.price),
        color: treatment.color,
        isActive: treatment.isActive ?? true,
        status: (treatment.isActive ?? true) ? 'active' : 'inactive'
      });
    }
    navigate({
      to: '/treatments',
      search: { tab, filters, editId: undefined },
      replace: true
    });
  }, [
    editId,
    resolvedTreatmentsData.data,
    treatments.treatmentDialog,
    navigate,
    tab,
    filters
  ]);

  const handleHighlightHandled = useCallback(() => {
    navigate({
      to: '/treatments',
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
    treatments,
    advancedFilters: serverFilters.advancedFilters,
    onSearchChange: setSearch,
    highlightedRowId: highlightId,
    onHighlightHandled: handleHighlightHandled,
    onTabPrefetch: prefetchTabData,
    serverSort
  };
}
