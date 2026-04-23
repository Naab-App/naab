import { DataTablePage } from '@/components/common/data-table/data-table-page';
import { AllergyDialog } from '@/components/dialogts/pages/_app/allergies/allergy-dialog';
import { DeleteAllergyDialog } from '@/components/dialogts/pages/_app/allergies/delete-allergy-dialog';
import type { AdvancedFiltersResultHook } from '@/hooks/common/advanced-filters';
import type { TableSortHook } from '@/hooks/common/sorting';
import type { AllergiesHook } from '@/hooks/pages/_app/allergies';

interface AllergiesTableProps {
  allergies: AllergiesHook;
  advancedFilters: AdvancedFiltersResultHook;
  onSearchChange: (value: string) => void;
  tableSort: TableSortHook;
  highlightedRowId?: string;
  onHighlightHandled?: () => void;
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
        onRowClick={props.allergies.handleRowClick}
        onRowHover={props.allergies.handleRowHover}
        highlightedRowId={props.highlightedRowId}
        onHighlightHandled={props.onHighlightHandled}
        searchResetToken={props.highlightedRowId}
        getRowId={(row) => row.id}
        columnSortMapping={props.tableSort.columnSortMapping}
        onSortingChange={props.tableSort.onSortingChange}
        manualTabFilter
      />
      <AllergyDialog allergyDialog={props.allergies.allergyDialog} />
      <DeleteAllergyDialog deleteDialog={props.allergies.deleteDialog} />
    </>
  );
}
