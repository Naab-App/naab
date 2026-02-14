import type { TreatmentTabFilter } from '@/schemas/routes/_app/treatments';
import { DataTablePage } from '@/components/common/data-table/data-table-page';
import { AddTreatmentDialog } from '@/components/dialogts/pages/_app/treatments/add-treatment-dialog';
import type { TreatmentsHook } from '@/hooks/pages/_app/treatments';

interface TreatmentsTableProps {
  treatments: TreatmentsHook;
  onTabPrefetch?: (value: TreatmentTabFilter) => Promise<void>;
}

export function TreatmentsTable(props: TreatmentsTableProps) {
  return (
    <>
      <DataTablePage
        tableId="treatments"
        columns={props.treatments.columns}
        data={props.treatments.data}
        isFetching={props.treatments.isFetching}
        tabs={props.treatments.tabs}
        action={props.treatments.action ?? undefined}
        rowActions={props.treatments.rowActions}
        labels={props.treatments.labels}
        filterFields={props.treatments.filterFields}
        tabFilter={props.treatments.tabFilter}
        onTabFilterChange={props.treatments.handleTabFilterChange}
        onTabPrefetch={props.onTabPrefetch}
        onRowClick={props.treatments.handleRowClick}
        onSearchChange={props.treatments.onSearchChange}
        onSortingChange={props.treatments.onSortingChange}
        initialSorting={props.treatments.initialSorting}
        customFilterFn={props.treatments.customFilterFn}
        serverPagination={props.treatments.serverPagination}
      />
      <AddTreatmentDialog
        addTreatmentDialog={props.treatments.addTreatmentDialog}
      />
    </>
  );
}
