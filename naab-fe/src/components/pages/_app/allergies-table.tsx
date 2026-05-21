import { DataTablePage } from '@/components/common/data-table/data-table-page/data-table-page';
import { PERMISSIONS } from '@/constants/core/permissions';
import type { AdvancedFiltersResultHook } from '@/hooks/common/advanced-filters';
import type { ServerPaginationConfig } from '@/hooks/common/data-table';
import type { TableSortHook } from '@/hooks/common/sorting';
import type { AllergiesHook } from '@/hooks/pages/_app/allergies';

interface AllergiesTableProps {
  allergies: AllergiesHook;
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

export function AllergiesTable(props: AllergiesTableProps) {
  return (
    <DataTablePage
      tableId="allergies"
      columns={props.allergies.columns}
      data={props.allergies.data}
      isLoading={props.allergies.isLoading}
      isFetching={props.allergies.isFetching}
      tabs={props.allergies.tabs}
      action={props.allergies.action}
      actionPermission={{ permission: PERMISSIONS.ALLERGIES_CREATE }}
      rowActions={props.allergies.rowActions}
      labels={props.allergies.labels}
      isSourceEmpty={props.isSourceEmpty}
      isError={props.isError}
      onRetry={props.onRetry}
      advancedFilters={props.advancedFilters}
      onSearchChange={props.onSearchChange}
      tabFilter={props.allergies.tabFilter}
      onTabFilterChange={props.allergies.handleTabFilterChange}
      onRowClick={props.allergies.handleRowClick}
      isRowClickable={() => props.allergies.canUpdateAllergies}
      highlightedRowId={props.highlightedRowId}
      onHighlightHandled={props.onHighlightHandled}
      searchResetToken={props.highlightedRowId}
      getRowId={(row) => row.id}
      columnSortMapping={props.tableSort.columnSortMapping}
      onSortingChange={props.tableSort.onSortingChange}
      serverPagination={props.serverPagination}
      manualTabFilter
    />
  );
}
