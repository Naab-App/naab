import { useMemo } from 'react';
import type { InvoiceListItem } from '@/api/invoices/types';
import { deriveFilterFields } from '@/components/common/data-table/advanced-filters/derive-filter-fields';
import { useDataTable } from '@/hooks/common/data-table';
import { useAdvancedFilters } from '@/hooks/common/use-advanced-filters';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import { useDeleteInvoiceDialog } from '@/hooks/pages/_app/sales/delete-invoice-dialog';
import { usePaymentDialog } from '@/hooks/pages/_app/sales/payment-dialog';
import { useInvoicesTable } from '@/hooks/pages/_app/sales/sales-table';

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

  const resolvedFilterFields = useMemo(
    () => deriveFilterFields(invoicesTable.columns, invoicesTable.data),
    [invoicesTable.columns, invoicesTable.data]
  );

  const advancedFilters = useAdvancedFilters({ fields: resolvedFilterFields });

  const filteredData = useMemo(() => {
    if (!advancedFilters.isActive || resolvedFilterFields.length === 0) {
      return invoicesTable.data;
    }

    return advancedFilters.filterData(invoicesTable.data);
  }, [advancedFilters.isActive, advancedFilters.filterData, invoicesTable.data, resolvedFilterFields.length]);

  const dataTable = useDataTable({
    columns: invoicesTable.columns,
    data: filteredData,
    autoResetPageIndex: false,
    searchFields: invoicesTable.searchFields,
    initialSorting: invoicesTable.initialSorting,
    onSortingChange: invoicesTable.onSortingChange,
    serverPagination: invoicesTable.serverPagination
  });

  const handleRowClick = (invoice: InvoiceListItem) => {
    paymentDialog.openDialog(invoice);
  };

  return {
    invoicesTable,
    dataTable,
    advancedFilters: resolvedFilterFields.length > 0 ? advancedFilters : undefined,
    deleteInvoiceDialog,
    handleRowClick
  };
}
