import { DataTablePage } from '@/components/common/data-table/data-table-page/data-table-page';
import { PERMISSIONS } from '@/constants/core/permissions';
import type { AdvancedFiltersResultHook } from '@/hooks/common/advanced-filters';
import type { ServerPaginationConfig } from '@/hooks/common/data-table';
import type { TableSortHook } from '@/hooks/common/sorting';
import type { TreatmentsHook } from '@/hooks/pages/_app/treatments';

interface TreatmentsTableProps {
  treatments: TreatmentsHook;
  advancedFilters: AdvancedFiltersResultHook;
  onSearchChange: (value: string) => void;
  tableSort: TableSortHook;
  serverPagination?: ServerPaginationConfig;
  isSourceEmpty?: boolean;
  isError?: boolean;
  onRetry?: () => void;
  highlightedRowId?: string;
  onHighlightHandled?: () => void;
}

export function TreatmentsTable(props: TreatmentsTableProps) {
  return (
    <DataTablePage
      tableId="treatments"
      columns={props.treatments.columns}
      data={props.treatments.data}
      isLoading={props.treatments.isLoading}
      isFetching={props.treatments.isFetching}
      tabs={props.treatments.tabs}
      action={props.treatments.action}
      actionPermission={{ permission: PERMISSIONS.TREATMENTS_CREATE }}
      rowActions={props.treatments.rowActions}
      labels={props.treatments.labels}
      isSourceEmpty={props.isSourceEmpty}
      isError={props.isError}
      onRetry={props.onRetry}
      advancedFilters={props.advancedFilters}
      onSearchChange={props.onSearchChange}
      tabFilter={props.treatments.tabFilter}
      onTabFilterChange={props.treatments.handleTabFilterChange}
      onRowClick={props.treatments.handleRowClick}
      isRowClickable={() => props.treatments.canUpdateTreatments}
      highlightedRowId={props.highlightedRowId}
      onHighlightHandled={props.onHighlightHandled}
      searchResetToken={props.highlightedRowId}
      getRowId={(row) => row.id}
      columnSortMapping={props.tableSort.columnSortMapping}
      onSortingChange={props.tableSort.onSortingChange}
      serverPagination={props.serverPagination}
      manualTabFilter
      minVisibleRows={2}
      rowHeight={45}
    />
  );
}
