import { useCallback } from 'react';
import type { InvoiceListItem } from '@/lib/convex/data/invoices';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import { useDeleteInvoiceDialog } from '@/hooks/pages/_app/sales/delete-invoice-dialog';
import { usePaymentDialog } from '@/hooks/pages/_app/sales/payment-dialog';
import { useInvoicesTable } from '@/hooks/pages/_app/sales/sales-table';

interface PatientInvoicesPagePropsHook {
  patientDetail: PatientDetailHook;
}

export function usePatientInvoicesPage(props: PatientInvoicesPagePropsHook) {
  const patientId = props.patientDetail.patientId;
  const deleteInvoiceDialog = useDeleteInvoiceDialog();
  const paymentDialog = usePaymentDialog();
  const invoicesTable = useInvoicesTable({
    patientId,
    onDeleteInvoice: deleteInvoiceDialog.openDialog
  });

  const openPaymentDialog = paymentDialog.openDialog;
  const handleRowClick = useCallback(
    (invoice: InvoiceListItem) => {
      openPaymentDialog(invoice);
    },
    [openPaymentDialog]
  );

  return {
    invoicesTable,
    advancedFilters: invoicesTable.advancedFilters,
    onSearchChange: invoicesTable.onSearchChange,
    deleteInvoiceDialog,
    handleRowClick
  };
}

export type PatientInvoicesPageHook = ReturnType<typeof usePatientInvoicesPage>;
