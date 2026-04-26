import { DataTablePage } from '@/components/common/data-table/data-table-page/data-table-page';
import type { AdvancedFiltersResultHook } from '@/hooks/common/advanced-filters';
import type { TableSortHook } from '@/hooks/common/sorting';
import type { StaffHook } from '@/hooks/pages/_app/staff';

interface StaffTableProps {
  staff: StaffHook;
  advancedFilters: AdvancedFiltersResultHook;
  onSearchChange: (value: string) => void;
  tableSort: TableSortHook;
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
      rowActions={props.staff.rowActions}
      labels={props.staff.labels}
      tabFilter={props.staff.tabFilter}
      onTabFilterChange={props.staff.handleTabFilterChange}
      advancedFilters={props.advancedFilters}
      onSearchChange={props.onSearchChange}
      onRowClick={props.staff.onRowClick}
      columnSortMapping={props.tableSort.columnSortMapping}
      clientSortedColumnIds={['status']}
      onSortingChange={props.tableSort.onSortingChange}
      manualTabFilter
    />
  );
}
