import type { TreatmentTabFilter } from '@/schemas/routes/_app/treatments';
import { DataTablePage } from '@/components/common/data-table/data-table-page';
import { AddTreatmentDialog } from '@/components/dialogts/pages/_app/treatments/add-treatment-dialog';
import type { ServerSortHook } from '@/hooks/common/sorting';
import type { UseAdvancedFiltersReturn } from '@/hooks/common/use-advanced-filters';
import type { TreatmentsHook } from '@/hooks/pages/_app/treatments';

interface TreatmentsTableProps {
  treatments: TreatmentsHook;
  advancedFilters: UseAdvancedFiltersReturn;
  onSearchChange: (value: string) => void;
  serverSort: ServerSortHook;
  highlightedRowId?: string;
  onHighlightHandled?: () => void;
  onTabPrefetch?: (value: TreatmentTabFilter) => Promise<void>;
  showInitialSkeleton?: boolean;
}

export function TreatmentsTable(props: TreatmentsTableProps) {
  return (
    <>
      <DataTablePage
        tableId="treatments"
        columns={props.treatments.columns}
        data={props.treatments.data}
        isLoading={props.treatments.isLoading}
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
        highlightedRowId={props.highlightedRowId}
        onHighlightHandled={props.onHighlightHandled}
        searchResetToken={props.highlightedRowId}
        getRowId={(row) => row.id}
        columnSortMapping={props.serverSort.columnSortMapping}
        onSortingChange={props.serverSort.onSortingChange}
        serverSideTabs
        minVisibleRows={2}
        rowHeight={45}
        showInitialSkeleton={props.showInitialSkeleton}
      />
      <AddTreatmentDialog
        addTreatmentDialog={props.treatments.addTreatmentDialog}
      />
    </>
  );
}
