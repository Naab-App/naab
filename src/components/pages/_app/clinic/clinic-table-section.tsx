import type { Expense } from '@/api/expenses/types';
import { Tabs } from '@/components/common/custom-tabs';
import { DataTableActionBar } from '@/components/common/data-table/data-table-action-bar';
import { DataTableCore } from '@/components/common/data-table/data-table-core';
import { DataTablePagination } from '@/components/common/data-table/data-table-pagination';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import { ExpenseDetailDialog } from '@/components/dialogts/pages/_app/clinic/expense-detail-dialog';
import { useDataTable } from '@/hooks/common/data-table';
import { useClinicTables } from '@/hooks/pages/_app/clinic/clinic-tables';
import { useExpenseDetailDialog } from '@/hooks/pages/_app/clinic/expense-detail-dialog';
import { cn } from '@/utils/common/cn';

export function ClinicTableSection() {
  const clinicTables = useClinicTables();
  const expenseDetailDialog = useExpenseDetailDialog();

  const dentistsDataTable = useDataTable({
    columns: clinicTables.dentistColumns,
    data: clinicTables.dentistsData,
    initialSorting: clinicTables.dentistSorting,
    onSortingChange: clinicTables.onDentistSortingChange
  });

  const transactionsDataTable = useDataTable({
    columns: clinicTables.transactionColumns,
    data: clinicTables.transactionsData,
    initialSorting: clinicTables.transactionSorting,
    onSortingChange: clinicTables.onTransactionSortingChange
  });

  const expensesDataTable = useDataTable({
    columns: clinicTables.expenseColumns,
    data: clinicTables.expensesData
  });

  if (clinicTables.isLoading) {
    return (
      <div className="flex flex-col flex-1 min-h-0 w-full px-4 md:pt-4 pb-4 md:pb-6 items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  const handleExpenseRowClick = (expense: Expense) => {
    expenseDetailDialog.handleOpen(expense.id);
  };

  const currentTabConfig = (() => {
    switch (clinicTables.tabFilter) {
      case 'transactions':
        return {
          dataTable: transactionsDataTable,
          labels: clinicTables.labels.transactions,
          advancedFilters: clinicTables.transactionAdvancedFilters,
          onRowClick: undefined as ((row: never) => void) | undefined
        };
      case 'expenses':
        return {
          dataTable: expensesDataTable,
          labels: clinicTables.labels.expenses,
          advancedFilters: clinicTables.expenseAdvancedFilters,
          onRowClick: handleExpenseRowClick as (row: never) => void
        };
      default:
        return {
          dataTable: dentistsDataTable,
          labels: clinicTables.labels.topDoctors,
          advancedFilters: clinicTables.dentistAdvancedFilters,
          onRowClick: undefined as ((row: never) => void) | undefined
        };
    }
  })();

  return (
    <div className="flex flex-col flex-1 min-h-0 w-full px-4 md:pt-4 pb-4 md:pb-6">
      <Tabs
        tabs={clinicTables.tabs.tabs}
        activeTab={clinicTables.tabFilter}
        onTabChange={clinicTables.handleTabFilterChange}
      />
      <div className="mt-2 md:mt-4 max-md:mb-1 shrink-0">
        <DataTableActionBar
          dataTable={currentTabConfig.dataTable}
          entriesKey={currentTabConfig.labels.entriesKey}
          entriesIcon={currentTabConfig.labels.entriesIcon}
          advancedFilters={currentTabConfig.advancedFilters}
        />
      </div>
      <div
        className={cn(
          'mt-3 md:mt-6 flex-1 min-h-0 overflow-hidden transition-opacity',
          clinicTables.isFetching && 'opacity-50'
        )}
      >
        <DataTableCore
          dataTable={currentTabConfig.dataTable}
          labels={currentTabConfig.labels}
          onRowClick={currentTabConfig.onRowClick}
        />
      </div>
      <div className="shrink-0 mt-auto">
        <DataTablePagination
          dataTable={currentTabConfig.dataTable}
          labels={currentTabConfig.labels}
        />
      </div>
      <ExpenseDetailDialog expenseDetailDialog={expenseDetailDialog} />
    </div>
  );
}
