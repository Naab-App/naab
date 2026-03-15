import type { InvoiceListItem } from '@/api/invoices/types';
import { DataTablePage } from '@/components/common/data-table/data-table-page';
import { PaymentDetailsDialog } from '@/components/dialogts/pages/_app/sales/payment-details-dialog';
import { DeleteInvoiceDialog } from '@/components/dialogts/pages/_app/sales/sales-table-section/delete-invoice-dialog';
import { InvoicePaymentsExpansionRow } from '@/components/pages/_app/sales/sales-table-section/invoice-payments-expansion-row';
import type { SalesTableSectionHook } from '@/hooks/pages/_app/sales/sales-table-section';

interface SalesTableSectionProps {
  salesTableSection: SalesTableSectionHook;
  showInitialSkeleton?: boolean;
}

export function SalesTableSection(props: SalesTableSectionProps) {
  const {
    deleteInvoiceDialog,
    paymentDetailsDialog,
    salesTable,
    handleRowClick,
    isInvoiceRowClickable,
    shouldIgnoreInvoiceRowClick,
    getInvoiceRowClassName,
    isInvoiceRowExpanded
  } = props.salesTableSection;

  const renderExpandedInvoiceRow = (
    invoice: InvoiceListItem,
    colSpan: number
  ) => (
    <InvoicePaymentsExpansionRow
      payments={invoice.payments}
      colSpan={colSpan}
      invoiceId={invoice.id}
      invoice={invoice}
    />
  );

  return (
    <>
      <DataTablePage
        tableId="sales"
        columns={salesTable.columns}
        data={salesTable.data}
        isLoading={salesTable.isLoading}
        isFetching={salesTable.isFetching}
        tabs={salesTable.tabs}
        action={salesTable.action ?? undefined}
        rowActions={salesTable.rowActions}
        labels={salesTable.labels}
        advancedFilters={salesTable.advancedFilters}
        onSearchChange={salesTable.onSearchChange}
        onRowClick={handleRowClick}
        isRowClickable={isInvoiceRowClickable}
        shouldIgnoreRowClick={shouldIgnoreInvoiceRowClick}
        getRowClassName={getInvoiceRowClassName}
        isRowExpanded={isInvoiceRowExpanded}
        canExpand={salesTable.canExpand}
        renderExpandedRow={renderExpandedInvoiceRow}
        tabFilter={salesTable.tabFilter}
        onTabFilterChange={salesTable.handleTabFilterChange}
        columnSortMapping={salesTable.serverSort.columnSortMapping}
        onSortingChange={salesTable.serverSort.onSortingChange}
        serverSideTabs
        showInitialSkeleton={props.showInitialSkeleton}
      />
      <DeleteInvoiceDialog deleteInvoiceDialog={deleteInvoiceDialog} />
      <PaymentDetailsDialog paymentDetailsDialog={paymentDetailsDialog} />
    </>
  );
}
