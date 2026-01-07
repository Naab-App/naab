import { useEffect, useRef } from 'react';

import { useTranslation } from 'react-i18next';

import {
  DataTableActionBar,
  DataTablePagination,
  DataTableTabs
} from '@/components/common/data-table';
import { PaymentDialog } from '@/components/pages/_app/sales/payment-dialog';
import { useBulkDeleteDialog } from '@/hooks/common/bulk-delete-dialog';
import { useDataTable } from '@/hooks/common/data-table';
import {
  useDeleteInvoiceDialog,
  usePaymentDialog,
  useSalesTable
} from '@/hooks/pages/_app/sales';
import type { InvoiceListItem } from '@/api/invoices/types';

import { SalesDataTable } from './sales-data-table';
import { DeleteInvoiceDialog } from './delete-invoice-dialog';

export function SalesTableSection() {
  const { t } = useTranslation();
  const deleteInvoiceDialog = useDeleteInvoiceDialog();
  const bulkDeleteDialog = useBulkDeleteDialog();
  const salesTable = useSalesTable({ onCancelInvoice: deleteInvoiceDialog.openDialog });
  const paymentDialog = usePaymentDialog();
  const selectedRowsRef = useRef<InvoiceListItem[]>([]);

  const dataTable = useDataTable({
    columns: salesTable.columns,
    data: salesTable.data,
    tabs: salesTable.tabs,
    pageSize: 8,
    initialTabFilter: salesTable.tabFilter,
    autoResetPageIndex: false
  });

  useEffect(() => {
    if (dataTable.tabFilter === salesTable.tabFilter) {
      return;
    }
    dataTable.handleTabChange(salesTable.tabFilter);
  }, [dataTable.handleTabChange, dataTable.tabFilter, salesTable.tabFilter]);

  const handleRowClick = (invoice: InvoiceListItem) => {
    paymentDialog.openDialog(invoice);
  };

  const handleTabChange = (value: string) => {
    if (value === dataTable.tabFilter) {
      return;
    }
    dataTable.handleTabChange(value);
    salesTable.handleTabFilterChange(value);
  };

  const tabsProps = {
    dataTable: { ...dataTable, handleTabChange },
    tabs: salesTable.tabs.tabs,
    allLabel: salesTable.labels.allTabLabel
  };

  const handleBulkDeleteConfirm = () => {
    for (const invoice of selectedRowsRef.current) {
      deleteInvoiceDialog.openDialog(invoice);
      break;
    }
    dataTable.handleSelectAll(false);
  };

  const handleBulkDelete = (selectedRows: InvoiceListItem[]) => {
    if (selectedRows.length === 0) return;
    selectedRowsRef.current = selectedRows;
    bulkDeleteDialog.openDialog({
      itemCount: selectedRows.length,
      itemName: t('sales.bulkDelete.itemName' as never),
      onConfirm: handleBulkDeleteConfirm
    });
  };

  const actionBarProps = {
    dataTable,
    entriesLabel: salesTable.labels.entriesLabel,
    entriesIcon: salesTable.labels.entriesIcon,
    onBulkDelete: handleBulkDelete
  };

  const coreProps = {
    dataTable,
    emptyTitle: salesTable.labels.emptyTitle,
    emptyDescription: salesTable.labels.emptyDescription,
    emptyIcon: salesTable.labels.emptyIcon,
    onRowClick: handleRowClick,
    isRowExpanded: salesTable.isRowExpanded,
    canExpand: salesTable.canExpand
  };

  const paginationProps = {
    dataTable,
    previousLabel: salesTable.labels.previousLabel,
    nextLabel: salesTable.labels.nextLabel
  };

  return (
    <>
      <div className="flex flex-col h-full w-full p-6 pt-0">
        <DataTableTabs props={tabsProps} />
        <div className="mt-4">
          <DataTableActionBar props={actionBarProps} />
        </div>
        <div className="mt-6">
          <SalesDataTable props={coreProps} />
        </div>
        <DataTablePagination props={paginationProps} />
      </div>
      <PaymentDialog paymentDialog={paymentDialog} />
      <DeleteInvoiceDialog deleteInvoiceDialog={deleteInvoiceDialog} />
    </>
  );
}
