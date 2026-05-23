import { DataTablePage } from '@/components/common/data-table/data-table-page/data-table-page';
import { PERMISSIONS } from '@/constants/core/permissions';
import type { FamiliesPageResultHook } from '@/hooks/pages/_app/families-page';

export function FamiliesTable(props: FamiliesPageResultHook) {
  return (
    <DataTablePage
      tableId="families"
      columns={props.families.columns}
      data={props.families.data}
      isLoading={props.families.isLoading}
      isFetching={props.families.isFetching}
      tabs={props.families.tabs}
      action={props.families.action}
      actionPermission={{ permission: PERMISSIONS.FAMILIES_CREATE }}
      rowActions={props.families.rowActions}
      labels={props.families.labels}
      isSourceEmpty={props.isSourceEmpty}
      isError={props.isError}
      onRetry={props.onRetry}
      advancedFilters={props.advancedFilters}
      onSearchChange={props.onSearchChange}
      tabFilter={props.families.tabFilter}
      onTabFilterChange={props.families.handleTabFilterChange}
      onRowClick={props.families.handleRowClick}
      onRowHover={props.families.handleRowHover}
      isRowClickable={() => props.families.canReadFamilies}
      columnSortMapping={props.tableSort.columnSortMapping}
      onSortingChange={props.tableSort.onSortingChange}
      serverPagination={props.serverPagination}
      manualTabFilter
    />
  );
}
