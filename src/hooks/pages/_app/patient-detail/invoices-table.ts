import { useMemo } from 'react';

import type { InvoiceListItem } from '@/api/invoices/types';

import { useDataTable } from '@/hooks/common/data-table';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import {
  useDeleteInvoiceDialog,
  useInvoicesTable,
  usePaymentDialog
} from '@/hooks/pages/_app/sales';

interface UsePatientInvoicesTableProps {
  patientDetail: PatientDetailHook;
}

export type PatientInvoicesTableHook = ReturnType<
  typeof usePatientInvoicesTable
>;

export function usePatientInvoicesTable(props: UsePatientInvoicesTableProps) {
  const patientId = props.patientDetail.patientId;
  const deleteInvoiceDialog = useDeleteInvoiceDialog();
  const paymentDialog = usePaymentDialog();
  const invoicesTable = useInvoicesTable({
    patientId,
    onDeleteInvoice: deleteInvoiceDialog.openDialog
  });
  const filteredData = useMemo(() => {
    if (!patientId) {
      return invoicesTable.data;
    }
    return invoicesTable.data.filter(
      (invoice) => invoice.patientId === patientId
    );
  }, [invoicesTable.data, patientId]);
  const dataTable = useDataTable({
    columns: invoicesTable.columns,
    data: filteredData,
    pageSize: 10,
    autoResetPageIndex: false,
    searchFields: invoicesTable.searchFields,
    initialSorting: invoicesTable.initialSorting,
    onSortingChange: invoicesTable.onSortingChange
  });

  const handleRowClick = (invoice: InvoiceListItem) => {
    paymentDialog.openDialog(invoice);
  };

  return {
    invoicesTable,
    dataTable,
    deleteInvoiceDialog,
    handleRowClick
  };
}
