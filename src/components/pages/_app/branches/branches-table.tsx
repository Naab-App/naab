import { useRef } from 'react';

import { useTranslation } from 'react-i18next';

import { AddBranchDialog } from './add-branch-dialog';
import { DataTablePage } from '@/components/common/data-table';
import { useBulkDeleteDialog } from '@/hooks/common/bulk-delete-dialog';
import type { BranchesHook, Branch } from '@/hooks/pages/_app/branches';

interface BranchesTableProps {
  branches: BranchesHook;
}

interface BranchesTableComponentProps {
  props: BranchesTableProps;
}

export function BranchesTable(props: BranchesTableComponentProps) {
  const { t } = useTranslation();
  const tableProps = props.props;
  const bulkDeleteDialog = useBulkDeleteDialog();
  const selectedRowsRef = useRef<Branch[]>([]);

  const handleBulkDeleteConfirm = () => {
    // TODO: Implement actual bulk delete API call
    // eslint-disable-next-line no-console
    console.log('Bulk delete branches:', selectedRowsRef.current);
  };

  const handleBulkDelete = (selectedRows: Branch[]) => {
    if (selectedRows.length === 0) return;
    selectedRowsRef.current = selectedRows;
    bulkDeleteDialog.openDialog({
      itemCount: selectedRows.length,
      itemName: t('branches.bulkDelete.itemName' as never),
      onConfirm: handleBulkDeleteConfirm
    });
  };

  const dataTableProps = {
    columns: tableProps.branches.columns,
    data: tableProps.branches.data,
    tabs: tableProps.branches.tabs,
    action: tableProps.branches.action,
    labels: tableProps.branches.labels,
    pageSize: 8,
    tabFilter: tableProps.branches.tabFilter,
    onTabFilterChange: tableProps.branches.handleTabFilterChange,
    onBulkDelete: handleBulkDelete,
    onRowClick: tableProps.branches.handleRowClick
  };

  return (
    <>
      <DataTablePage props={dataTableProps} />
      <AddBranchDialog
        addBranchDialog={tableProps.branches.addBranchDialog}
      />
    </>
  );
}
