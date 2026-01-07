import { useRef } from 'react';

import { StethoscopeIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { AddTreatmentPlanDialog } from './treatment-plans';
import { DataTablePage } from '@/components/common/data-table';
import { useBulkDeleteDialog } from '@/hooks/common/bulk-delete-dialog';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import { useAddTreatmentPlanDialog } from '@/hooks/pages/_app/patient-detail/add-treatment-plan-dialog';
import {
  useTreatmentPlansTable,
  type TreatmentPlanRow
} from '@/hooks/pages/_app/patient-detail/treatment-plans-table';

interface TabTreatmentPlansProps {
  patientDetail: PatientDetailHook;
}

interface TabTreatmentPlansComponentProps {
  props: TabTreatmentPlansProps;
}

export function TabTreatmentPlans(props: TabTreatmentPlansComponentProps) {
  const { t } = useTranslation();
  const tabProps = props.props;
  const bulkDeleteDialog = useBulkDeleteDialog();
  const selectedRowsRef = useRef<TreatmentPlanRow[]>([]);

  const addTreatmentPlanDialog = useAddTreatmentPlanDialog({
    patientId: tabProps.patientDetail.patientId,
    dentistId: tabProps.patientDetail.patient.primaryDentistId ?? ''
  });
  const handleOpenTreatmentPlanDialog = (treatmentPlan?: TreatmentPlanRow) => {
    addTreatmentPlanDialog.openDialog(treatmentPlan?.raw);
  };
  const treatmentPlansTable = useTreatmentPlansTable({
    patientDetail: tabProps.patientDetail,
    onOpenDialog: handleOpenTreatmentPlanDialog
  });

  const handleBulkDeleteConfirm = () => {
    // TODO: Implement actual bulk delete API call
    // eslint-disable-next-line no-console
    console.log('Bulk delete treatment plans:', selectedRowsRef.current);
  };

  const handleBulkDelete = (selectedRows: TreatmentPlanRow[]) => {
    if (selectedRows.length === 0) return;
    selectedRowsRef.current = selectedRows;
    bulkDeleteDialog.openDialog({
      itemCount: selectedRows.length,
      itemName: t('patientDetail.treatmentPlans.bulkDelete.itemName' as never),
      onConfirm: handleBulkDeleteConfirm
    });
  };

  const dataTableProps = {
    columns: treatmentPlansTable.columns,
    data: treatmentPlansTable.data,
    action: treatmentPlansTable.action,
    labels: {
      ...treatmentPlansTable.labels,
      emptyIcon: StethoscopeIcon
    },
    pageSize: 10,
    onRowClick: treatmentPlansTable.handleRowClick,
    onBulkDelete: handleBulkDelete
  };

  return (
    <>
      <DataTablePage props={dataTableProps} />
      <AddTreatmentPlanDialog dialog={addTreatmentPlanDialog} />
    </>
  );
}
