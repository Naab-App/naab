import { AddTreatmentPlanDialog } from './treatment-plans';
import { DataTablePage } from '@/components/common/data-table';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import { useAddTreatmentPlanDialog } from '@/hooks/pages/_app/patient-detail/add-treatment-plan-dialog';
import {
  type TreatmentPlanRow,
  useTreatmentPlansTable
} from '@/hooks/pages/_app/patient-detail/treatment-plans-table';

interface TabTreatmentPlansProps {
  patientDetail: PatientDetailHook;
}

export function TabTreatmentPlans(props: TabTreatmentPlansProps) {
  const patientDetail = props.patientDetail;

  const addTreatmentPlanDialog = useAddTreatmentPlanDialog({
    patientId: patientDetail.patientId,
    dentistId: patientDetail.patient.primaryDentistId ?? ''
  });
  const handleOpenTreatmentPlanDialog = (treatmentPlan?: TreatmentPlanRow) => {
    addTreatmentPlanDialog.openDialog(treatmentPlan?.raw);
  };
  const treatmentPlansTable = useTreatmentPlansTable({
    patientDetail,
    onOpenDialog: handleOpenTreatmentPlanDialog
  });

  const dataTableProps = {
    columns: treatmentPlansTable.columns,
    data: treatmentPlansTable.data,
    labels: treatmentPlansTable.labels,
    pageSize: 8,
    onRowClick: treatmentPlansTable.handleRowClick
  };

  return (
    <>
      <DataTablePage {...dataTableProps} />
      <AddTreatmentPlanDialog dialog={addTreatmentPlanDialog} />
    </>
  );
}
