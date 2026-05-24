import { useCallback, useMemo } from 'react';
import type { DataTablePageProps } from '@/@types/common/components/data-table/data-table-page';
import { PERMISSIONS } from '@/constants/core/permissions';
import { allergyListQuery } from '@/lib/convex/data/allergies';
import type {
  AllergyListItem,
  AllergySortBy,
  GetAllergiesQueryParams
} from '@/lib/convex/data/allergies/types';
import { clinics as clinicHooks } from '@/lib/convex/data/clinics';
import type { AllergyTabFilter } from '@/schemas/routes/_app/allergies';
import { useSearch } from '@tanstack/react-router';
import type { ColumnDef } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import { useTablePageQuery } from '@/hooks/common/table-page-query';
import { useUrlEditIdConsumer } from '@/hooks/common/url-edit-id-consumer';
import { useUrlHighlight } from '@/hooks/common/url-highlight';
import {
  buildAllergiesColumns,
  type AllergiesHook,
  useAllergies
} from '@/hooks/pages/_app/allergies';

const COLUMN_SORT_MAPPING: ColumnSortMapping<AllergySortBy> = {
  name: 'name',
  dangerLevel: 'dangerLevel',
  description: 'description'
};

const DEFAULT_TAB_FILTER: AllergyTabFilter = 'all';

type AllergyTableRow = AllergiesHook['data'][number];

function allergiesTabToParams(
  tab: AllergyTabFilter
): Partial<GetAllergiesQueryParams> {
  if (tab !== 'all') {
    return { dangerLevel: tab };
  }

  return {};
}

export type AllergiesPageHook = ReturnType<typeof useAllergiesPage>;

export function useAllergiesPage() {
  const { t } = useTranslation();
  const { tab, filters, editId, highlightId } = useSearch({
    from: '/_app/allergies'
  });
  const columns = useMemo(() => buildAllergiesColumns(t), [t]);

  const activeClinic = clinicHooks.useGetActiveClinicSelection().data;
  const activeClinicId = activeClinic?.id ?? null;
  const clinicScopeParams: Partial<GetAllergiesQueryParams> | undefined =
    activeClinicId !== null ? { clinicId: activeClinicId } : undefined;
  const isClinicSelectionPending = activeClinic === undefined;

  const filterColumns = columns as ColumnDef<AllergyListItem, unknown>[];

  const tablePage = useTablePageQuery({
    route: { to: '/allergies' },
    defaultTab: DEFAULT_TAB_FILTER,
    currentTab: tab,
    currentFilters: filters,
    columns: filterColumns,
    feature: 'allergies',
    columnSortMapping: COLUMN_SORT_MAPPING,
    query: allergyListQuery,
    tabToParams: allergiesTabToParams,
    extraParams: clinicScopeParams,
    sourceScopeParams: clinicScopeParams,
    enabled: activeClinicId !== null
  });

  const allergies = useAllergies({
    allergiesData: tablePage.data.data,
    isLoading: isClinicSelectionPending || tablePage.isLoading,
    isFetching: isClinicSelectionPending || tablePage.isFetching,
    tabFilter: tablePage.tabFilter,
    onTabFilterChange: tablePage.onTabFilterChange,
    columns
  });

  useUrlEditIdConsumer({
    to: '/allergies',
    editId,
    items: tablePage.data.data,
    getId: (a) => a.id,
    onConsume: (a) => {
      allergies.allergyDialog.openEditDialog({
        id: a.id,
        name: a.name,
        description: a.description,
        dangerLevel: a.dangerLevel
      });
    }
  });

  const highlight = useUrlHighlight({ to: '/allergies', highlightId });

  const isAllergyRowClickable = useCallback(
    (_row: AllergyTableRow) => allergies.canUpdateAllergies,
    [allergies.canUpdateAllergies]
  );

  const dataTablePageProps = useMemo(
    (): DataTablePageProps<AllergyTableRow, unknown, AllergyTabFilter> => ({
      tableId: 'allergies',
      columns: allergies.columns,
      data: allergies.data,
      isLoading: allergies.isLoading,
      isFetching: allergies.isFetching,
      tabs: allergies.tabs,
      action: allergies.action,
      actionPermission: { permission: PERMISSIONS.ALLERGIES_CREATE },
      rowActions: allergies.rowActions,
      labels: allergies.labels,
      isSourceEmpty: tablePage.isSourceEmpty,
      isError: tablePage.isError,
      onRetry: tablePage.refetch,
      advancedFilters: tablePage.advancedFilters,
      onSearchChange: tablePage.onSearchChange,
      tabFilter: allergies.tabFilter,
      onTabFilterChange: allergies.handleTabFilterChange,
      onRowClick: allergies.handleRowClick,
      isRowClickable: isAllergyRowClickable,
      highlightedRowId: highlight.highlightedRowId,
      onHighlightHandled: highlight.onHighlightHandled,
      searchResetToken: highlight.highlightedRowId,
      getRowId: (row) => row.id,
      columnSortMapping: tablePage.tableSort.columnSortMapping,
      onSortingChange: tablePage.tableSort.onSortingChange,
      serverPagination: tablePage.serverPagination,
      manualTabFilter: true
    }),
    [
      allergies.action,
      allergies.columns,
      allergies.data,
      allergies.handleRowClick,
      allergies.handleTabFilterChange,
      allergies.isFetching,
      allergies.isLoading,
      allergies.labels,
      allergies.rowActions,
      allergies.tabFilter,
      allergies.tabs,
      highlight.highlightedRowId,
      highlight.onHighlightHandled,
      isAllergyRowClickable,
      tablePage.advancedFilters,
      tablePage.isError,
      tablePage.isSourceEmpty,
      tablePage.onSearchChange,
      tablePage.refetch,
      tablePage.serverPagination,
      tablePage.tableSort.columnSortMapping,
      tablePage.tableSort.onSortingChange
    ]
  );

  return {
    allergies,
    dataTablePageProps
  };
}
