import { AddBranchDialog } from './add-branch-dialog';
import { DataTablePage } from '@/components/common/data-table';
import type { BranchesHook } from '@/hooks/pages/_app/branches';

interface BranchesTableProps {
  branches: BranchesHook;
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
        tabFilter={props.branches.tabFilter}
        onTabFilterChange={props.branches.handleTabFilterChange}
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
