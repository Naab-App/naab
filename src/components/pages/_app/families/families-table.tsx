import { DataTablePage } from '@/components/common/data-table/data-table-page/data-table-page';
import type { AdvancedFiltersResultHook } from '@/hooks/common/advanced-filters';
import type { TableSortHook } from '@/hooks/common/sorting';
import type { FamiliesHook } from '@/hooks/pages/_app/families';

interface FamiliesTableProps {
  families: FamiliesHook;
  advancedFilters: AdvancedFiltersResultHook;
  onSearchChange: (value: string) => void;
  tableSort: TableSortHook;
  isSourceEmpty?: boolean;
}

export function FamiliesTable(props: FamiliesTableProps) {
  return (
    <DataTablePage
      tableId="families"
      columns={props.families.columns}
      data={props.families.data}
      isLoading={props.families.isLoading}
      isFetching={props.families.isFetching}
      tabs={props.families.tabs}
      action={props.families.action}
      rowActions={props.families.rowActions}
      labels={props.families.labels}
      isSourceEmpty={props.isSourceEmpty}
      advancedFilters={props.advancedFilters}
      onSearchChange={props.onSearchChange}
      tabFilter={props.families.tabFilter}
      onTabFilterChange={props.families.handleTabFilterChange}
      onRowClick={props.families.handleRowClick}
      onRowHover={props.families.handleRowHover}
      columnSortMapping={props.tableSort.columnSortMapping}
      onSortingChange={props.tableSort.onSortingChange}
      manualTabFilter
    />
  );
}
