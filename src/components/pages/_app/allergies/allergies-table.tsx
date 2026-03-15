import { DataTablePage } from '@/components/common/data-table/data-table-page';
import { AddAllergyDialog } from '@/components/dialogts/pages/_app/allergies/add-allergy-dialog';
import { DeleteAllergyDialog } from '@/components/dialogts/pages/_app/allergies/delete-allergy-dialog';
import type { ServerSortHook } from '@/hooks/common/sorting';
import type { UseAdvancedFiltersReturn } from '@/hooks/common/use-advanced-filters';
import type { AllergiesHook } from '@/hooks/pages/_app/allergies';

interface AllergiesTableProps {
  allergies: AllergiesHook;
  advancedFilters: UseAdvancedFiltersReturn;
  onSearchChange: (value: string) => void;
  serverSort: ServerSortHook;
  highlightedRowId?: string;
  onHighlightHandled?: () => void;
  onTabPrefetch?: (
    value: Parameters<NonNullable<AllergiesHook['handleTabFilterChange']>>[0]
  ) => Promise<void>;
  showInitialSkeleton?: boolean;
}

export function AllergiesTable(props: AllergiesTableProps) {
  return (
    <>
      <DataTablePage
        tableId="allergies"
        columns={props.allergies.columns}
        data={props.allergies.data}
        isLoading={props.allergies.isLoading}
        isFetching={props.allergies.isFetching}
        tabs={props.allergies.tabs}
        action={props.allergies.action ?? undefined}
        rowActions={props.allergies.rowActions}
        labels={props.allergies.labels}
        advancedFilters={props.advancedFilters}
        onSearchChange={props.onSearchChange}
        tabFilter={props.allergies.tabFilter}
        onTabFilterChange={props.allergies.handleTabFilterChange}
        onTabPrefetch={props.onTabPrefetch}
        onRowClick={props.allergies.handleRowClick}
        onRowHover={props.allergies.handleRowHover}
        highlightedRowId={props.highlightedRowId}
        onHighlightHandled={props.onHighlightHandled}
        searchResetToken={props.highlightedRowId}
        getRowId={(row) => row.id}
        columnSortMapping={props.serverSort.columnSortMapping}
        onSortingChange={props.serverSort.onSortingChange}
        serverSideTabs
        showInitialSkeleton={props.showInitialSkeleton}
      />
      <AddAllergyDialog allergyDialog={props.allergies.allergyDialog} />
      <DeleteAllergyDialog deleteDialog={props.allergies.deleteDialog} />
    </>
  );
}
