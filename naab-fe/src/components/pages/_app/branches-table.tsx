import { DataTablePage } from '@/components/common/data-table/data-table-page/data-table-page';
import { PERMISSIONS } from '@/constants/core/permissions';
import type { AdvancedFiltersResultHook } from '@/hooks/common/advanced-filters';
import type { ServerPaginationConfig } from '@/hooks/common/data-table';
import type { TableSortHook } from '@/hooks/common/sorting';
import type { BranchesHook } from '@/hooks/pages/_app/branches';

interface BranchesTableProps {
  branches: BranchesHook;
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

export function BranchesTable(props: BranchesTableProps) {
  return (
    <DataTablePage
      tableId="branches"
      columns={props.branches.columns}
      data={props.branches.data}
      isLoading={props.branches.isLoading}
      isFetching={props.branches.isFetching}
      action={props.branches.action}
      actionPermission={{ permission: PERMISSIONS.BRANCHES_CREATE }}
      labels={props.branches.labels}
      isSourceEmpty={props.isSourceEmpty}
      isError={props.isError}
      onRetry={props.onRetry}
      advancedFilters={props.advancedFilters}
      onSearchChange={props.onSearchChange}
      onRowClick={props.branches.handleRowClick}
      isRowClickable={() => props.branches.canUpdateBranches}
      highlightedRowId={props.highlightedRowId}
      onHighlightHandled={props.onHighlightHandled}
      searchResetToken={props.highlightedRowId}
      getRowId={(row) => row.id}
      columnSortMapping={props.tableSort.columnSortMapping}
      onSortingChange={props.tableSort.onSortingChange}
      serverPagination={props.serverPagination}
    />
  );
}
