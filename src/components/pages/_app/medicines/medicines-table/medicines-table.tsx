import { DataTablePage } from '@/components/common/data-table/data-table-page';
import { DeleteMedicineDialog } from '@/components/dialogts/pages/_app/medicines/delete-medicine-dialog';
import { MedicineDialog } from '@/components/dialogts/pages/_app/medicines/medicine-dialog';
import type { TableSortHook } from '@/hooks/common/sorting';
import type { MedicinesHook } from '@/hooks/pages/_app/medicines';

interface MedicinesTableProps {
  medicines: MedicinesHook;
  tableSort: TableSortHook;
  highlightedRowId?: string;
  onHighlightHandled?: () => void;
}

export function MedicinesTable(props: MedicinesTableProps) {
  return (
    <>
      <DataTablePage
        tableId="medicines"
        savedFiltersFeature="medicines"
        columns={props.medicines.columns}
        data={props.medicines.data}
        isLoading={props.medicines.isLoading}
        isFetching={props.medicines.isFetching}
        tabs={props.medicines.tabs}
        action={props.medicines.action}
        rowActions={props.medicines.rowActions}
        labels={props.medicines.labels}
        tabFilter={props.medicines.tabFilter}
        onTabFilterChange={props.medicines.handleTabFilterChange}
        onSearchChange={props.medicines.onSearchChange}
        onRowHover={props.medicines.handleRowHover}
        highlightedRowId={props.highlightedRowId}
        onHighlightHandled={props.onHighlightHandled}
        searchResetToken={props.highlightedRowId}
        getRowId={(row) => row.id}
        columnSortMapping={props.tableSort.columnSortMapping}
        onSortingChange={props.tableSort.onSortingChange}
        serverSideSearch
        manualTabFilter
      />
      <MedicineDialog
        isOpen={props.medicines.medicineDialog.isOpen}
        onClose={props.medicines.medicineDialog.close}
        medicine={props.medicines.medicineDialog.medicine}
      />
      <DeleteMedicineDialog deleteDialog={props.medicines.deleteDialog} />
    </>
  );
}
