import { useMemo } from 'react';
import type { DataTablePageProps } from '@/@types/common/components/data-table/data-table-page';
import { PERMISSIONS } from '@/constants/core/permissions';
import { clinics as clinicHooks } from '@/lib/convex/data/clinics';
import type {
  GetMedicinesQueryParams,
  MedicineListItem,
  MedicineSortBy
} from '@/lib/convex/data/medicines';
import { medicineListQuery } from '@/lib/convex/data/medicines/queries';
import type { MedicineTabFilter } from '@/schemas/routes/_app/medicines';
import { useSearch } from '@tanstack/react-router';
import type { ColumnDef } from '@tanstack/react-table';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import { useTablePageQuery } from '@/hooks/common/table-page-query';
import { useUrlEditIdConsumer } from '@/hooks/common/url-edit-id-consumer';
import { useUrlHighlight } from '@/hooks/common/url-highlight';
import {
  type MedicinesHook,
  useMedicines,
  useMedicinesColumns
} from '@/hooks/pages/_app/medicines';

type MedicineTableRow = MedicinesHook['data'][number];

type MedicineListTableParams = GetMedicinesQueryParams & {
  clinicId: string;
};

export type MedicinesPageHook = ReturnType<typeof useMedicinesPage>;

const COLUMN_SORT_MAPPING: ColumnSortMapping<MedicineSortBy> = {
  name: 'name',
  dosage: 'dosage',
  route: 'route',
  frequency: 'frequency',
  duration: 'duration',
  updatedAt: { field: 'updatedAt', type: 'date' }
};

const DEFAULT_TAB_FILTER: MedicineTabFilter = 'all';

function medicinesTabToParams(
  tab: MedicineTabFilter
): Partial<GetMedicinesQueryParams> {
  if (tab !== 'all') {
    return { tab };
  }

  return {};
}

export function useMedicinesPage() {
  const { tab, filters, editId, highlightId } = useSearch({
    from: '/_app/medicines'
  });
  const tabFilter = tab ?? DEFAULT_TAB_FILTER;
  const medicinesColumns = useMedicinesColumns();
  const filterColumns = medicinesColumns as ColumnDef<
    MedicineListItem,
    unknown
  >[];

  const activeClinic = clinicHooks.useGetActiveClinicSelection().data;
  const activeClinicParams =
    activeClinic !== undefined && activeClinic !== null
      ? { clinicId: activeClinic.id }
      : undefined;

  const tablePage = useTablePageQuery<
    MedicineListTableParams,
    MedicineListItem,
    MedicineTabFilter,
    MedicineSortBy
  >({
    route: { to: '/medicines' },
    defaultTab: DEFAULT_TAB_FILTER,
    currentTab: tabFilter,
    currentFilters: filters,
    columns: filterColumns,
    feature: 'medicines',
    columnSortMapping: COLUMN_SORT_MAPPING,
    query: medicineListQuery,
    tabToParams: medicinesTabToParams,
    extraParams: activeClinicParams,
    sourceScopeParams: activeClinicParams,
    enabled: activeClinic !== undefined && activeClinic !== null
  });

  const isMedicinesLoading = activeClinic === undefined || tablePage.isLoading;

  const medicines = useMedicines({
    medicinesData: tablePage.data.data,
    isLoading: isMedicinesLoading,
    isFetching: activeClinic === undefined || tablePage.isFetching,
    tabFilter,
    onTabFilterChange: tablePage.onTabFilterChange,
    onSearchChange: tablePage.onSearchChange
  });

  useUrlEditIdConsumer({
    to: '/medicines',
    editId,
    items: tablePage.data.data,
    getId: (item) => item.id,
    onConsume: medicines.medicineDialog.openEdit
  });

  const highlight = useUrlHighlight({ to: '/medicines', highlightId });

  const dataTablePageProps = useMemo(
    (): DataTablePageProps<MedicineTableRow, unknown, MedicineTabFilter> => ({
      tableId: 'medicines',
      savedFiltersFeature: 'medicines',
      columns: medicines.columns,
      data: medicines.data,
      isLoading: medicines.isLoading,
      isFetching: medicines.isFetching,
      tabs: medicines.tabs,
      action: medicines.action,
      actionPermission: { permission: PERMISSIONS.MEDICINES_CREATE },
      rowActions: medicines.rowActions,
      labels: medicines.labels,
      isSourceEmpty: tablePage.isSourceEmpty,
      isError: tablePage.isError,
      onRetry: tablePage.refetch,
      advancedFilters: tablePage.advancedFilters,
      tabFilter: medicines.tabFilter,
      onTabFilterChange: medicines.handleTabFilterChange,
      onSearchChange: medicines.onSearchChange,
      highlightedRowId: highlight.highlightedRowId,
      onHighlightHandled: highlight.onHighlightHandled,
      searchResetToken: highlight.highlightedRowId,
      getRowId: (row) => row.id,
      columnSortMapping: tablePage.tableSort.columnSortMapping,
      onSortingChange: tablePage.tableSort.onSortingChange,
      serverSideSearch: true,
      manualTabFilter: true
    }),
    [
      highlight.highlightedRowId,
      highlight.onHighlightHandled,
      medicines.action,
      medicines.columns,
      medicines.data,
      medicines.handleTabFilterChange,
      medicines.isFetching,
      medicines.isLoading,
      medicines.labels,
      medicines.onSearchChange,
      medicines.rowActions,
      medicines.tabFilter,
      medicines.tabs,
      tablePage.advancedFilters,
      tablePage.isError,
      tablePage.isSourceEmpty,
      tablePage.refetch,
      tablePage.tableSort.columnSortMapping,
      tablePage.tableSort.onSortingChange
    ]
  );

  return {
    medicines,
    dataTablePageProps
  };
}
