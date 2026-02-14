import type { Expense } from '@/api/expenses/types';
import { Tabs } from '@/components/common/custom-tabs';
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

  const activeTable = (() => {
    switch (clinicTables.tabFilter) {
      case 'top-doctors':
        return (
          <DataTableCore
            dataTable={dentistsDataTable}
            labels={clinicTables.labels.topDoctors}
          />
        );
      case 'transactions':
        return (
          <DataTableCore
            dataTable={transactionsDataTable}
            labels={clinicTables.labels.transactions}
          />
        );
      case 'expenses':
        return (
          <DataTableCore
            dataTable={expensesDataTable}
            labels={clinicTables.labels.expenses}
            onRowClick={handleExpenseRowClick}
          />
        );
      default:
        return (
          <DataTableCore
            dataTable={dentistsDataTable}
            labels={clinicTables.labels.topDoctors}
          />
        );
    }
  })();

  const activePagination = (() => {
    switch (clinicTables.tabFilter) {
      case 'top-doctors':
        return (
          <DataTablePagination
            dataTable={dentistsDataTable}
            labels={clinicTables.labels.topDoctors}
          />
        );
      case 'transactions':
        return (
          <DataTablePagination
            dataTable={transactionsDataTable}
            labels={clinicTables.labels.transactions}
          />
        );
      case 'expenses':
        return (
          <DataTablePagination
            dataTable={expensesDataTable}
            labels={clinicTables.labels.expenses}
          />
        );
      default:
        return (
          <DataTablePagination
            dataTable={dentistsDataTable}
            labels={clinicTables.labels.topDoctors}
          />
        );
    }
  })();

  return (
    <div className="flex flex-col flex-1 min-h-0 w-full px-4 md:pt-4 pb-4 md:pb-6">
      <Tabs
        tabs={clinicTables.tabs.tabs}
        activeTab={clinicTables.tabFilter}
        onTabChange={clinicTables.handleTabFilterChange}
      />
      <div
        className={cn(
          'mt-4 md:mt-6 flex-1 min-h-0 overflow-hidden transition-opacity',
          clinicTables.isFetching && 'opacity-50'
        )}
      >
        {activeTable}
      </div>
      <div className="shrink-0 mt-auto">{activePagination}</div>
      <ExpenseDetailDialog expenseDetailDialog={expenseDetailDialog} />
    </div>
  );
}
