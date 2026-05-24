import { useCallback, useMemo } from 'react';
import type { DataTablePageProps } from '@/@types/common/components/data-table/data-table-page';
import type { InvoiceListItem } from '@/lib/convex/data/invoices';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import { useDeleteInvoiceDialog } from '@/hooks/pages/_app/sales/delete-invoice-dialog';
import { useInvoiceDataTableRowInteractions } from '@/hooks/pages/_app/sales/invoice-data-table-row-interactions';
import { openPaymentDialogForSalesInvoice } from '@/hooks/pages/_app/sales/payment-dialog';
import { useInvoicesTable } from '@/hooks/pages/_app/sales/sales-table';

interface PatientInvoicesTablePropsHook {
  patientDetail: PatientDetailHook;
}

export function usePatientInvoicesTable(props: PatientInvoicesTablePropsHook) {
  const patientId = props.patientDetail.patientId;
  const deleteInvoiceDialog = useDeleteInvoiceDialog();
  const invoicesTable = useInvoicesTable({
    patientId,
    onDeleteInvoice: deleteInvoiceDialog.openDialog
  });
  const invoiceRowInteractions = useInvoiceDataTableRowInteractions(
    invoicesTable.isRowExpanded
  );

  const handleRowClick = useCallback((invoice: InvoiceListItem) => {
    openPaymentDialogForSalesInvoice(invoice);
  }, []);

  const dataTablePageProps = useMemo(
    (): Omit<
      DataTablePageProps<InvoiceListItem, unknown>,
      'renderExpandedRow'
    > => ({
      tableId: 'patient-invoices',
      columns: invoicesTable.columns,
      data: invoicesTable.data,
      isLoading: invoicesTable.isLoading,
      isFetching: invoicesTable.isFetching,
      rowActions: invoicesTable.rowActions,
      labels: invoicesTable.labels,
      isSourceEmpty: invoicesTable.isSourceEmpty,
      isError: invoicesTable.isError,
      onRetry: invoicesTable.refetch,
      advancedFilters: invoicesTable.advancedFilters,
      onSearchChange: invoicesTable.onSearchChange,
      onRowClick: handleRowClick,
      canExpand: invoicesTable.canExpand,
      isRowExpanded: invoiceRowInteractions.isInvoiceRowExpanded,
      shouldIgnoreRowClick: invoiceRowInteractions.shouldIgnoreInvoiceRowClick,
      getRowClassName: invoiceRowInteractions.getInvoiceRowClassName,
      columnSortMapping: invoicesTable.tableSort.columnSortMapping,
      onSortingChange: invoicesTable.tableSort.onSortingChange,
      containerClassName: 'px-0'
    }),
    [
      handleRowClick,
      invoiceRowInteractions.getInvoiceRowClassName,
      invoiceRowInteractions.isInvoiceRowExpanded,
      invoiceRowInteractions.shouldIgnoreInvoiceRowClick,
      invoicesTable.advancedFilters,
      invoicesTable.canExpand,
      invoicesTable.columns,
      invoicesTable.data,
      invoicesTable.isError,
      invoicesTable.isFetching,
      invoicesTable.isLoading,
      invoicesTable.isSourceEmpty,
      invoicesTable.labels,
      invoicesTable.onSearchChange,
      invoicesTable.refetch,
      invoicesTable.rowActions,
      invoicesTable.tableSort.columnSortMapping,
      invoicesTable.tableSort.onSortingChange
    ]
  );

  return {
    invoicesTable,
    deleteInvoiceDialog,
    dataTablePageProps
  };
}

export type PatientInvoicesTableHook = ReturnType<typeof usePatientInvoicesTable>;
