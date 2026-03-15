import { DataTablePage } from '@/components/common/data-table/data-table-page';
import { AddPrescriptionTemplateDialog } from '@/components/dialogts/pages/_app/prescriptions/add-prescription-table-dialog';
import { DeletePrescriptionTemplateDialog } from '@/components/dialogts/pages/_app/prescriptions/delete-prescription-dialog';
import type { ServerSortHook } from '@/hooks/common/sorting';
import type { PrescriptionTemplatesHook } from '@/hooks/pages/_app/prescriptions';

interface PrescriptionsTableProps {
  prescriptionTemplates: PrescriptionTemplatesHook;
  serverSort: ServerSortHook;
  highlightedRowId?: string;
  onHighlightHandled?: () => void;
  showInitialSkeleton?: boolean;
}

export function PrescriptionsTable(props: PrescriptionsTableProps) {
  return (
    <>
      <DataTablePage
        tableId="prescription-templates"
        columns={props.prescriptionTemplates.columns}
        data={props.prescriptionTemplates.data}
        isLoading={props.prescriptionTemplates.isLoading}
        isFetching={props.prescriptionTemplates.isFetching}
        action={props.prescriptionTemplates.action}
        rowActions={props.prescriptionTemplates.rowActions}
        labels={props.prescriptionTemplates.labels}
        onSearchChange={props.prescriptionTemplates.onSearchChange}
        onRowHover={props.prescriptionTemplates.handleRowHover}
        highlightedRowId={props.highlightedRowId}
        onHighlightHandled={props.onHighlightHandled}
        searchResetToken={props.highlightedRowId}
        getRowId={(row) => row.id}
        columnSortMapping={props.serverSort.columnSortMapping}
        onSortingChange={props.serverSort.onSortingChange}
        serverSideSearch
        showInitialSkeleton={props.showInitialSkeleton}
      />
      <AddPrescriptionTemplateDialog
        isOpen={props.prescriptionTemplates.addDialog.isOpen}
        onClose={props.prescriptionTemplates.addDialog.close}
      />
      <AddPrescriptionTemplateDialog
        isOpen={props.prescriptionTemplates.editDialog.isOpen}
        onClose={props.prescriptionTemplates.editDialog.close}
        editData={props.prescriptionTemplates.editDialog.template}
      />
      <DeletePrescriptionTemplateDialog
        deleteDialog={props.prescriptionTemplates.deleteDialog}
      />
    </>
  );
}
