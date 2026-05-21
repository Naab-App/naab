import { DataTablePage } from '@/components/common/data-table/data-table-page/data-table-page';
import { PERMISSIONS } from '@/constants/core/permissions';
import type { AdvancedFiltersResultHook } from '@/hooks/common/advanced-filters';
import type { TableSortHook } from '@/hooks/common/sorting';
import type { StaffHook } from '@/hooks/pages/_app/staff';

const STAFF_HIGHLIGHTED_ROW_CLASS_NAME =
  '[&>td]:bg-primary/10 [&:hover>td]:bg-primary/10';

interface StaffTableProps {
  staff: StaffHook;
  advancedFilters: AdvancedFiltersResultHook;
  onSearchChange: (value: string) => void;
  tableSort: TableSortHook;
  isSourceEmpty?: boolean;
  isError?: boolean;
  onRetry?: () => void;
  highlightedRowId?: string;
  onHighlightHandled?: () => void;
}

export function StaffTable(props: StaffTableProps) {
  return (
    <DataTablePage
      tableId="staff"
      columns={props.staff.columns}
      data={props.staff.data}
      isLoading={props.staff.isLoading}
      isFetching={props.staff.isFetching}
      tabs={props.staff.tabs}
      action={props.staff.action}
      actionPermission={{
        allOf: [PERMISSIONS.STAFF_INVITE, PERMISSIONS.ROLES_READ]
      }}
      rowActions={props.staff.rowActions}
      labels={props.staff.labels}
      isSourceEmpty={props.isSourceEmpty}
      isError={props.isError}
      onRetry={props.onRetry}
      tabFilter={props.staff.tabFilter}
      onTabFilterChange={props.staff.handleTabFilterChange}
      advancedFilters={props.advancedFilters}
      onSearchChange={props.onSearchChange}
      onRowClick={props.staff.onRowClick}
      onRowHover={props.staff.onRowHover}
      isRowClickable={props.staff.isRowClickable}
      highlightedRowId={props.highlightedRowId}
      highlightedRowClassName={STAFF_HIGHLIGHTED_ROW_CLASS_NAME}
      instantHighlightedRowEntry
      onHighlightHandled={props.onHighlightHandled}
      searchResetToken={props.highlightedRowId}
      getRowId={(row) => row.memberId}
      columnSortMapping={props.tableSort.columnSortMapping}
      clientSortedColumnIds={['status']}
      onSortingChange={props.tableSort.onSortingChange}
      manualTabFilter
    />
  );
}
