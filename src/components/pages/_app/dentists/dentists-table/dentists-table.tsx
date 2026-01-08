import { useRef } from 'react';

import { useTranslation } from 'react-i18next';

import { AddDentistDialog } from './add-dentist-dialog';
import { EditDentistDialog } from './edit-dentist-dialog';
import { PendingInvitations } from './pending-invitations';
import { DataTablePage } from '@/components/common/data-table';
import { useBulkDeleteDialog } from '@/hooks/common/bulk-delete-dialog';
import type { DentistsHook, Dentist } from '@/hooks/pages/_app/dentists';

interface DentistsTableProps {
  dentists: DentistsHook;
}

interface DentistsTableComponentProps {
  props: DentistsTableProps;
}

export function DentistsTable(props: DentistsTableComponentProps) {
  const { t } = useTranslation();
  const tableProps = props.props;
  const bulkDeleteDialog = useBulkDeleteDialog();
  const selectedRowsRef = useRef<Dentist[]>([]);

  const handleBulkDeleteConfirm = () => {
    // TODO: Implement actual bulk delete API call
    // eslint-disable-next-line no-console
    console.log('Bulk delete dentists:', selectedRowsRef.current);
  };

  const handleBulkDelete = (selectedRows: Dentist[]) => {
    if (selectedRows.length === 0) return;
    selectedRowsRef.current = selectedRows;
    bulkDeleteDialog.openDialog({
      itemCount: selectedRows.length,
      itemName: t('dentists.bulkDelete.itemName' as never),
      onConfirm: handleBulkDeleteConfirm
    });
  };

  const dataTableProps = {
    columns: tableProps.dentists.columns,
    data: tableProps.dentists.data,
    tabs: tableProps.dentists.tabs,
    action: tableProps.dentists.action,
    labels: tableProps.dentists.labels,
    pageSize: 8,
    tabFilter: tableProps.dentists.tabFilter,
    onTabFilterChange: tableProps.dentists.handleTabFilterChange,
    onBulkDelete: handleBulkDelete,
    onRowClick: tableProps.dentists.handleRowClick
  };

  return (
    <>
      <PendingInvitations dentists={tableProps.dentists} />
      <DataTablePage props={dataTableProps} />
      <AddDentistDialog
        addDentistDialog={tableProps.dentists.addDentistDialog}
      />
      <EditDentistDialog
        editDentistDialog={tableProps.dentists.editDentistDialog}
      />
    </>
  );
}
