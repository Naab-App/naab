import { DataTablePage } from '@/components/common/data-table/data-table-page';
import { AddBranchDialog } from '@/components/dialogts/pages/_app/branches/add-branch-dialog';
import type { BranchesHook } from '@/hooks/pages/_app/branches';

interface BranchesTableProps {
  branches: BranchesHook;
  onTabPrefetch?: (
    value: Parameters<BranchesHook['handleTabFilterChange']>[0]
  ) => Promise<void>;
}

export function BranchesTable(props: BranchesTableProps) {
  return (
    <>
      <DataTablePage
        tableId="branches"
        columns={props.branches.columns}
        data={props.branches.data}
        isFetching={props.branches.isFetching}
        tabs={props.branches.tabs}
        action={props.branches.action ?? undefined}
        labels={props.branches.labels}
        filterFields={props.branches.filterFields}
        tabFilter={props.branches.tabFilter}
        onTabFilterChange={props.branches.handleTabFilterChange}
        onTabPrefetch={props.onTabPrefetch}
        onRowClick={props.branches.handleRowClick}
        onSearchChange={props.branches.onSearchChange}
        onSortingChange={props.branches.onSortingChange}
        initialSorting={props.branches.initialSorting}
        serverPagination={props.branches.serverPagination}
      />
      <AddBranchDialog addBranchDialog={props.branches.addBranchDialog} />
    </>
  );
}
