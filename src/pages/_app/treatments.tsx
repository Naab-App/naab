import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '@/lib/app-data';
import type {
  GetTreatmentsQueryParams,
  TreatmentSortBy
} from '@/lib/domain-types/treatments';
import type { TreatmentTabFilter } from '@/schemas/routes/_app/treatments';
import { keepPreviousData, useQueryClient } from '@/lib/react-query-compat';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { TreatmentsTable } from '@/components/pages/_app/treatments/treatments-table';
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

export function TreatmentsPage() {
  const queryClient = useQueryClient();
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

  const treatmentsQuery = api.treatments.hooks.useGetTreatments(queryParams, {
    placeholderData: keepPreviousData
  });

  const resolvedTreatmentsData = useResolvedPaginatedQueryData(
    treatmentsQuery.data,
    treatmentsQuery.isFetching,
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

  const prefetchTabData = useCallback(
    async (value: TreatmentTabFilter) => {
      await queryClient.ensureQueryData(
        api.treatments.queryOptions.list(
          buildTreatmentsQueryParams(value, undefined, undefined)
        )
      );
    },
    [queryClient]
  );

  const treatments = useTreatments({
    treatmentsData: resolvedTreatmentsData,
    isLoading: treatmentsQuery.isLoading,
    isFetching: treatmentsQuery.isFetching,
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
  }, [editId, filters, navigate, tab]);

  return (
    <TreatmentsTable
      treatments={treatments}
      advancedFilters={serverFilters.advancedFilters}
      onSearchChange={setSearch}
      highlightedRowId={highlightId}
      onHighlightHandled={handleHighlightHandled}
      onTabPrefetch={prefetchTabData}
      serverSort={serverSort}
    />
  );
}
