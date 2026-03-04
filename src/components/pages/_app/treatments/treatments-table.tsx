import type { TreatmentTabFilter } from '@/schemas/routes/_app/treatments';
import { DataTablePage } from '@/components/common/data-table/data-table-page';
import { AddTreatmentDialog } from '@/components/dialogts/pages/_app/treatments/add-treatment-dialog';
import type { UseAdvancedFiltersReturn } from '@/hooks/common/use-advanced-filters';
import type { TreatmentsHook } from '@/hooks/pages/_app/treatments';

interface TreatmentsTableProps {
  treatments: TreatmentsHook;
  advancedFilters: UseAdvancedFiltersReturn;
  onSearchChange: (value: string) => void;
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
        advancedFilters={props.advancedFilters}
        onSearchChange={props.onSearchChange}
        tabFilter={props.treatments.tabFilter}
        onTabFilterChange={props.treatments.handleTabFilterChange}
        onTabPrefetch={props.onTabPrefetch}
        onRowClick={props.treatments.handleRowClick}
        serverSideTabs
        minVisibleRows={2}
        rowHeight={45}
      />
      <AddTreatmentDialog
        addTreatmentDialog={props.treatments.addTreatmentDialog}
      />
    </>
  );
}
