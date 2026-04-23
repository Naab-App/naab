import { DataTablePage } from '@/components/common/data-table/data-table-page';
import { AddBranchDialog } from '@/components/dialogts/pages/_app/branches/add-branch-dialog';
import type { AdvancedFiltersResultHook } from '@/hooks/common/advanced-filters';
import type { TableSortHook } from '@/hooks/common/sorting';
import type { BranchesHook } from '@/hooks/pages/_app/branches';

interface BranchesTableProps {
  branches: BranchesHook;
  advancedFilters: AdvancedFiltersResultHook;
  onSearchChange: (value: string) => void;
  tableSort: TableSortHook;
  highlightedRowId?: string;
  onHighlightHandled?: () => void;
}

export function BranchesTable(props: BranchesTableProps) {
  return (
    <>
      <DataTablePage
        tableId="branches"
        columns={props.branches.columns}
        data={props.branches.data}
        isLoading={props.branches.isLoading}
        isFetching={props.branches.isFetching}
        tabs={props.branches.tabs}
        action={props.branches.action ?? undefined}
        labels={props.branches.labels}
        advancedFilters={props.advancedFilters}
        onSearchChange={props.onSearchChange}
        tabFilter={props.branches.tabFilter}
        onTabFilterChange={props.branches.handleTabFilterChange}
        onRowClick={props.branches.handleRowClick}
        onRowHover={props.branches.handleRowHover}
        highlightedRowId={props.highlightedRowId}
        onHighlightHandled={props.onHighlightHandled}
        searchResetToken={props.highlightedRowId}
        getRowId={(row) => row.id}
        columnSortMapping={props.tableSort.columnSortMapping}
        onSortingChange={props.tableSort.onSortingChange}
        manualTabFilter
      />
      <AddBranchDialog addBranchDialog={props.branches.addBranchDialog} />
    </>
  );
}
