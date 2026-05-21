import { DataTablePage } from '@/components/common/data-table/data-table-page/data-table-page';
import { PERMISSIONS } from '@/constants/core/permissions';
import type { AdvancedFiltersResultHook } from '@/hooks/common/advanced-filters';
import type { TableSortHook } from '@/hooks/common/sorting';
import type { MedicinesHook } from '@/hooks/pages/_app/medicines';

interface MedicinesTableProps {
  medicines: MedicinesHook;
  advancedFilters: AdvancedFiltersResultHook;
  tableSort: TableSortHook;
  isSourceEmpty?: boolean;
  isError?: boolean;
  onRetry?: () => void;
  highlightedRowId?: string;
  onHighlightHandled?: () => void;
}

export function MedicinesTable(props: MedicinesTableProps) {
  return (
    <DataTablePage
      tableId="medicines"
      savedFiltersFeature="medicines"
      columns={props.medicines.columns}
      data={props.medicines.data}
      isLoading={props.medicines.isLoading}
      isFetching={props.medicines.isFetching}
      tabs={props.medicines.tabs}
      action={props.medicines.action}
      actionPermission={{ permission: PERMISSIONS.MEDICINES_CREATE }}
      rowActions={props.medicines.rowActions}
      labels={props.medicines.labels}
      isSourceEmpty={props.isSourceEmpty}
      isError={props.isError}
      onRetry={props.onRetry}
      advancedFilters={props.advancedFilters}
      tabFilter={props.medicines.tabFilter}
      onTabFilterChange={props.medicines.handleTabFilterChange}
      onSearchChange={props.medicines.onSearchChange}
      highlightedRowId={props.highlightedRowId}
      onHighlightHandled={props.onHighlightHandled}
      searchResetToken={props.highlightedRowId}
      getRowId={(row) => row.id}
      columnSortMapping={props.tableSort.columnSortMapping}
      onSortingChange={props.tableSort.onSortingChange}
      serverSideSearch
      manualTabFilter
    />
  );
}
