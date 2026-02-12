import {
  DataTableActionBar,
  DataTableCore,
  DataTablePagination
} from '@/components/common/data-table';
import { DeleteInvoiceDialog } from '@/components/pages/_app/sales/sales-table-section';
import { InvoicePaymentsExpansionRow } from '@/components/pages/_app/sales/sales-table-section/invoice-payments-expansion-row';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import { usePatientInvoicesTable } from '@/hooks/pages/_app/patient-detail';
import { cn } from '@/utils/common';

interface TabInvoicesProps {
  patientDetail: PatientDetailHook;
}

export function TabInvoices(props: TabInvoicesProps) {
  const patientInvoicesTable = usePatientInvoicesTable({
    patientDetail: props.patientDetail
  });

  return (
    <>
      <div className="flex flex-col h-full w-full overflow-hidden px-0">
        <div className="mt-2 md:mt-4 max-md:mb-1 shrink-0">
          <DataTableActionBar
            dataTable={patientInvoicesTable.dataTable}
            entriesKey={patientInvoicesTable.invoicesTable.labels.entriesKey}
            entriesIcon={patientInvoicesTable.invoicesTable.labels.entriesIcon}
            onSearchChange={patientInvoicesTable.invoicesTable.onSearchChange}
          />
        </div>
        <div className="mt-3 md:mt-6 flex-1 min-h-0">
          <DataTableCore
            dataTable={patientInvoicesTable.dataTable}
            emptyTitle={patientInvoicesTable.invoicesTable.labels.emptyTitle}
            emptyDescription={
              patientInvoicesTable.invoicesTable.labels.emptyDescription
            }
            emptyIcon={patientInvoicesTable.invoicesTable.labels.emptyIcon}
            rowActions={patientInvoicesTable.invoicesTable.rowActions}
            onRowClick={patientInvoicesTable.handleRowClick}
            isRowClickable={(invoice) => invoice.status !== 'cancelled'}
            shouldIgnoreRowClick={(_invoice, event) => {
              const target = event.target as HTMLElement;
              return target.closest('button') !== null;
            }}
            getRowClassName={(invoice) =>
              cn(
                'hover:bg-background-surface/30',
                invoice.status === 'cancelled' && 'opacity-60',
                patientInvoicesTable.invoicesTable.isRowExpanded(invoice.id) &&
                  'bg-background-surface/20'
              )
            }
            isRowExpanded={(invoice) =>
              patientInvoicesTable.invoicesTable.isRowExpanded(invoice.id)
            }
            canExpand={patientInvoicesTable.invoicesTable.canExpand}
            renderExpandedRow={(invoice, colSpan) => (
              <InvoicePaymentsExpansionRow
                payments={invoice.payments}
                colSpan={colSpan}
                invoiceId={invoice.id}
              />
            )}
          />
        </div>
        <div className="shrink-0 mt-auto">
          <DataTablePagination
            dataTable={patientInvoicesTable.dataTable}
            previousLabel={
              patientInvoicesTable.invoicesTable.labels.previousLabel
            }
            nextLabel={patientInvoicesTable.invoicesTable.labels.nextLabel}
            documentsKey={
              patientInvoicesTable.invoicesTable.labels.documentsKey
            }
          />
        </div>
      </div>
      <DeleteInvoiceDialog
        deleteInvoiceDialog={patientInvoicesTable.deleteInvoiceDialog}
      />
    </>
  );
}
