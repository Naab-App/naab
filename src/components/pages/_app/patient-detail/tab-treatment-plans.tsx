import type { InvoiceListItem } from '@/api/invoices/types';
import { useNavigate } from '@tanstack/react-router';

import { DataTablePage } from '@/components/common/data-table';
import { DeleteTreatmentPlanDialog } from '@/components/pages/_app/patient-detail/delete-treatment-plan-dialog';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import { useDeleteTreatmentPlanDialog } from '@/hooks/pages/_app/patient-detail/delete-treatment-plan-dialog';
import {
  type TreatmentPlanRow,
  useTreatmentPlansTable
} from '@/hooks/pages/_app/patient-detail/treatment-plans-table';
import { usePaymentDialog } from '@/hooks/pages/_app/sales';

interface TabTreatmentPlansProps {
  patientDetail: PatientDetailHook;
}

export function TabTreatmentPlans(props: TabTreatmentPlansProps) {
  const patientDetail = props.patientDetail;
  const navigate = useNavigate();
  const paymentDialog = usePaymentDialog();
  const deleteTreatmentPlanDialog = useDeleteTreatmentPlanDialog();

  const handleNavigateToTreatmentPlan = (treatmentPlan?: TreatmentPlanRow) => {
    void navigate({
      to: '/treatment-plan/$patientId/$treatmentPlanId',
      params: {
        patientId: patientDetail.patientId,
        treatmentPlanId: treatmentPlan?.id ?? 'new'
      },
      search: {
        addVisit: false,
        visitDateTime: undefined,
        visitDuration: undefined
      }
    });
  };

  const handleInvoiceClick = (row: TreatmentPlanRow) => {
    if (!row.invoiceId || !row.invoiceNumber || !row.invoiceStatus) return;
    const procedures = row.raw.procedures ?? [];
    const appointments = procedures.map((proc) => ({
      id: proc.id,
      title: proc.name,
      startTime: String(proc.scheduledAt ?? proc.createdAt),
      endTime: String(proc.scheduledAt ?? proc.createdAt)
    }));
    const optimisticInvoice: InvoiceListItem = {
      id: row.invoiceId,
      invoiceNumber: row.invoiceNumber,
      patientId: row.patientId,
      treatmentPlanId: row.id,
      organizationId: patientDetail.patient.organizationId,
      title: row.title,
      status: row.invoiceStatus,
      totalAmount: row.estimatedCost,
      paidAmount: row.totalPaid,
      balance: row.balance,
      dueDate: null,
      notes: null,
      createdAt: row.createdAt,
      updatedAt: row.createdAt,
      patient: {
        id: patientDetail.patient.id,
        firstName: patientDetail.patient.firstName,
        lastName: patientDetail.patient.lastName
      },
      appointments,
      totalDurationMinutes: 0
    };
    paymentDialog.openDialog(optimisticInvoice);
  };

  const handleDeleteClick = (row: TreatmentPlanRow) => {
    deleteTreatmentPlanDialog.openDialog({
      id: row.id,
      title: row.title,
      totalPaid: row.totalPaid
    });
  };

  const treatmentPlansTable = useTreatmentPlansTable({
    patientDetail,
    onOpenDialog: handleNavigateToTreatmentPlan,
    onInvoiceClick: handleInvoiceClick,
    onDeleteClick: handleDeleteClick
  });

  const dataTableProps = {
    tableId: 'treatment-plans',
    columns: treatmentPlansTable.columns,
    data: treatmentPlansTable.data,
    isFetching: treatmentPlansTable.isFetching,
    labels: treatmentPlansTable.labels,
    onRowClick: treatmentPlansTable.handleRowClick,
    containerClassName: 'px-0 pb-0',
    onSortingChange: treatmentPlansTable.onSortingChange,
    initialSorting: treatmentPlansTable.initialSorting,
    serverPagination: treatmentPlansTable.serverPagination
  };

  return (
    <>
      <DataTablePage {...dataTableProps} />
      <DeleteTreatmentPlanDialog
        deleteTreatmentPlanDialog={deleteTreatmentPlanDialog}
      />
    </>
  );
}
