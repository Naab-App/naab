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

interface TabTreatmentPlansComponentProps {
  props: TabTreatmentPlansProps;
}

export function TabTreatmentPlans(props: TabTreatmentPlansComponentProps) {
  const tabProps = props.props;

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

  const dataTableProps = {
    columns: treatmentPlansTable.columns,
    data: treatmentPlansTable.data,
    labels: treatmentPlansTable.labels,
    pageSize: 10,
    onRowClick: treatmentPlansTable.handleRowClick
  };

  return (
    <>
      <DataTablePage props={dataTableProps} />
      <AddTreatmentPlanDialog dialog={addTreatmentPlanDialog} />
    </>
  );
}
