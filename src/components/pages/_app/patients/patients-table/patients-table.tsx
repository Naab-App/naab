import { useRef } from 'react';

import { useTranslation } from 'react-i18next';

import { AddPatientDialog } from './add-patient-dialog';
import { DataTablePage } from '@/components/common/data-table';
import { useBulkDeleteDialog } from '@/hooks/common/bulk-delete-dialog';
import type { PatientsHook, Patient } from '@/hooks/pages/_app/patients';

interface PatientsTableProps {
  patients: PatientsHook;
}

interface PatientsTableComponentProps {
  props: PatientsTableProps;
}

export function PatientsTable(props: PatientsTableComponentProps) {
  const { t } = useTranslation();
  const tableProps = props.props;
  const bulkDeleteDialog = useBulkDeleteDialog();
  const selectedRowsRef = useRef<Patient[]>([]);

  const handleBulkDeleteConfirm = () => {
    // TODO: Implement actual bulk delete API call
    // eslint-disable-next-line no-console
    console.log('Bulk delete patients:', selectedRowsRef.current);
  };

  const handleBulkDelete = (selectedRows: Patient[]) => {
    if (selectedRows.length === 0) return;
    selectedRowsRef.current = selectedRows;
    bulkDeleteDialog.openDialog({
      itemCount: selectedRows.length,
      itemName: t('patients.bulkDelete.itemName' as never),
      onConfirm: handleBulkDeleteConfirm
    });
  };

  const dataTableProps = {
    columns: tableProps.patients.columns,
    data: tableProps.patients.data,
    tabs: tableProps.patients.tabs,
    action: tableProps.patients.action,
    labels: tableProps.patients.labels,
    pageSize: 8,
    onRowClick: tableProps.patients.handleRowClick,
    onRowHover: tableProps.patients.handleRowHover,
    tabFilter: tableProps.patients.tabFilter,
    onTabFilterChange: tableProps.patients.handleTabFilterChange,
    onBulkDelete: handleBulkDelete
  };

  return (
    <>
      <DataTablePage props={dataTableProps} />
      <AddPatientDialog
        addPatientDialog={tableProps.patients.addPatientDialog}
      />
    </>
  );
}
