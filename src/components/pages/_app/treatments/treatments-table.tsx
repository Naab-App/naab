import { DataTablePage } from '@/components/common/data-table/data-table-page/data-table-page';
import type { AdvancedFiltersResultHook } from '@/hooks/common/advanced-filters';
import type { TableSortHook } from '@/hooks/common/sorting';
import type { TreatmentsHook } from '@/hooks/pages/_app/treatments';

interface TreatmentsTableProps {
  treatments: TreatmentsHook;
  advancedFilters: AdvancedFiltersResultHook;
  onSearchChange: (value: string) => void;
  tableSort: TableSortHook;
  isSourceEmpty?: boolean;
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
      rowActions={props.treatments.rowActions}
      labels={props.treatments.labels}
      isSourceEmpty={props.isSourceEmpty}
      advancedFilters={props.advancedFilters}
      onSearchChange={props.onSearchChange}
      tabFilter={props.treatments.tabFilter}
      onTabFilterChange={props.treatments.handleTabFilterChange}
      onRowClick={props.treatments.handleRowClick}
      highlightedRowId={props.highlightedRowId}
      onHighlightHandled={props.onHighlightHandled}
      searchResetToken={props.highlightedRowId}
      getRowId={(row) => row.id}
      columnSortMapping={props.tableSort.columnSortMapping}
      onSortingChange={props.tableSort.onSortingChange}
      manualTabFilter
      minVisibleRows={2}
      rowHeight={45}
    />
  );
}
