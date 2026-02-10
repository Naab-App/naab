import {
  DataTableActionBar,
  DataTablePagination
} from '@/components/common/data-table';
import {
  DeleteInvoiceDialog,
  SalesDataTable
} from '@/components/pages/_app/sales/sales-table-section';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import { usePatientInvoicesTable } from '@/hooks/pages/_app/patient-detail';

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
          <SalesDataTable
            dataTable={patientInvoicesTable.dataTable}
            emptyTitle={patientInvoicesTable.invoicesTable.labels.emptyTitle}
            emptyDescription={
              patientInvoicesTable.invoicesTable.labels.emptyDescription
            }
            emptyIcon={patientInvoicesTable.invoicesTable.labels.emptyIcon}
            onRowClick={patientInvoicesTable.handleRowClick}
            isRowExpanded={patientInvoicesTable.invoicesTable.isRowExpanded}
            canExpand={patientInvoicesTable.invoicesTable.canExpand}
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
