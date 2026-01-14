import { AddBranchDialog } from './add-branch-dialog';
import { DataTablePage } from '@/components/common/data-table';
import type { BranchesHook } from '@/hooks/pages/_app/branches';

interface BranchesTableProps {
  branches: BranchesHook;
}

interface BranchesTableComponentProps {
  props: BranchesTableProps;
}

export function BranchesTable(props: BranchesTableComponentProps) {
  const tableProps = props.props;

  const dataTableProps = {
    columns: tableProps.branches.columns,
    data: tableProps.branches.data,
    tabs: tableProps.branches.tabs,
    action: tableProps.branches.action,
    labels: tableProps.branches.labels,
    pageSize: 8,
    tabFilter: tableProps.branches.tabFilter,
    onTabFilterChange: tableProps.branches.handleTabFilterChange,
    onRowClick: tableProps.branches.handleRowClick
  };

  return (
    <>
      <DataTablePage props={dataTableProps} />
      <AddBranchDialog addBranchDialog={tableProps.branches.addBranchDialog} />
    </>
  );
}
