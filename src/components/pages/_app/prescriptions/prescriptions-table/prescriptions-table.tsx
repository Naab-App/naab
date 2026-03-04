import { DataTablePage } from '@/components/common/data-table/data-table-page';
import { AddPrescriptionTemplateDialog } from '@/components/dialogts/pages/_app/prescriptions/add-prescription-table-dialog';
import { DeletePrescriptionTemplateDialog } from '@/components/dialogts/pages/_app/prescriptions/delete-prescription-dialog';
import type { PrescriptionTemplatesHook } from '@/hooks/pages/_app/prescriptions';

interface PrescriptionsTableProps {
  prescriptionTemplates: PrescriptionTemplatesHook;
}

export function PrescriptionsTable(props: PrescriptionsTableProps) {
  return (
    <>
      <DataTablePage
        tableId="prescription-templates"
        columns={props.prescriptionTemplates.columns}
        data={props.prescriptionTemplates.data}
        isFetching={props.prescriptionTemplates.isFetching}
        action={props.prescriptionTemplates.action}
        rowActions={props.prescriptionTemplates.rowActions}
        labels={props.prescriptionTemplates.labels}
        onSearchChange={props.prescriptionTemplates.onSearchChange}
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
