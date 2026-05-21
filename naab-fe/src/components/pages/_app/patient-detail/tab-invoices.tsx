import type { MouseEvent, PointerEvent } from 'react';
import type { InvoiceListItem } from '@/lib/convex/data/invoices';
import { DataTablePage } from '@/components/common/data-table/data-table-page/data-table-page';
import { InvoicePaymentsExpansionRow } from '@/components/pages/_app/sales/sales-table-section/invoice-payments-expansion-row';
import type { PatientInvoicesPageHook } from '@/hooks/pages/_app/patient-detail/patient-invoices-page';
import { cn } from '@/utils/common/cn';

interface TabInvoicesProps {
  patientInvoicesPage: PatientInvoicesPageHook;
}

export function TabInvoices(props: TabInvoicesProps) {
  const { patientInvoicesPage } = props;
  const { invoicesTable } = patientInvoicesPage;

  const renderExpandedInvoiceRow = (
    invoice: InvoiceListItem,
    colSpan: number
  ) => (
    <InvoicePaymentsExpansionRow
      payments={invoice.payments}
      colSpan={colSpan}
      invoice={invoice}
    />
  );

  const shouldIgnoreRowClick = (
    _invoice: InvoiceListItem,
    event: MouseEvent<HTMLTableRowElement> | PointerEvent<HTMLTableRowElement>
  ) => (event.target as HTMLElement).closest('button') !== null;

  const getRowClassName = (invoice: InvoiceListItem) =>
    cn(
      'hover:bg-background-surface/30',
      invoicesTable.isRowExpanded(invoice.id) && 'bg-background-surface/20'
    );

  return (
    <>
      <DataTablePage
        tableId="patient-invoices"
        columns={invoicesTable.columns}
        data={invoicesTable.data}
        isLoading={invoicesTable.isLoading}
        isFetching={invoicesTable.isFetching}
        rowActions={invoicesTable.rowActions}
        labels={invoicesTable.labels}
        isSourceEmpty={invoicesTable.isSourceEmpty}
        isError={invoicesTable.isError}
        onRetry={invoicesTable.refetch}
        advancedFilters={patientInvoicesPage.advancedFilters}
        onSearchChange={patientInvoicesPage.onSearchChange}
        onRowClick={patientInvoicesPage.handleRowClick}
        canExpand={invoicesTable.canExpand}
        isRowExpanded={(invoice) => invoicesTable.isRowExpanded(invoice.id)}
        renderExpandedRow={renderExpandedInvoiceRow}
        shouldIgnoreRowClick={shouldIgnoreRowClick}
        getRowClassName={getRowClassName}
        columnSortMapping={invoicesTable.tableSort.columnSortMapping}
        onSortingChange={invoicesTable.tableSort.onSortingChange}
        containerClassName="px-0"
      />
    </>
  );
}
