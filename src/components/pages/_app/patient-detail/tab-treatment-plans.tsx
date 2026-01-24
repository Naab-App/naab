import { useNavigate } from '@tanstack/react-router';

import { DataTablePage } from '@/components/common/data-table';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import {
  type TreatmentPlanRow,
  useTreatmentPlansTable
} from '@/hooks/pages/_app/patient-detail/treatment-plans-table';

interface TabTreatmentPlansProps {
  patientDetail: PatientDetailHook;
}

export function TabTreatmentPlans(props: TabTreatmentPlansProps) {
  const patientDetail = props.patientDetail;
  const navigate = useNavigate();

  const handleNavigateToTreatmentPlan = (treatmentPlan?: TreatmentPlanRow) => {
    navigate({
      to: '/treatment-plan/$patientId/$treatmentPlanId',
      params: {
        patientId: patientDetail.patientId,
        treatmentPlanId: treatmentPlan?.id ?? 'new'
      }
    });
  };

  const treatmentPlansTable = useTreatmentPlansTable({
    patientDetail,
    onOpenDialog: handleNavigateToTreatmentPlan
  });

  const dataTableProps = {
    columns: treatmentPlansTable.columns,
    data: treatmentPlansTable.data,
    labels: treatmentPlansTable.labels,
    pageSize: 8,
    onRowClick: treatmentPlansTable.handleRowClick,
    containerClassName: 'px-0'
  };

  return <DataTablePage {...dataTableProps} />;
}
