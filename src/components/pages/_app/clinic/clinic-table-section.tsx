import type { Expense } from '@/api/expenses/types';
import { Tabs } from '@/components/common/custom-tabs';
import { DataTablePage } from '@/components/common/data-table/data-table-page';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import { ExpenseDetailDialog } from '@/components/dialogts/pages/_app/clinic/expense-detail-dialog';
import { useBreakpoint } from '@/hooks/common/use-breakpoint';
import { useClinicTables } from '@/hooks/pages/_app/clinic/clinic-tables';
import { useExpenseDetailDialog } from '@/hooks/pages/_app/clinic/expense-detail-dialog';
import { cn } from '@/utils/common/cn';

export function ClinicTableSection() {
  const clinicTables = useClinicTables();
  const expenseDetailDialog = useExpenseDetailDialog();
  const { isMobile } = useBreakpoint();

  if (clinicTables.isLoading) {
    return (
      <div className="flex flex-col flex-1 min-h-0 w-full px-4 md:pt-4 pb-4 items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  const handleExpenseRowClick = (expense: Expense) => {
    expenseDetailDialog.handleOpen(expense);
  };

  const tableContainerClassName = cn('pt-0', !isMobile && 'pb-4');

  return (
    <div className="flex flex-col flex-1 min-h-0 w-full">
      <div className="px-4 md:pt-4 shrink-0">
        <Tabs
          tabs={clinicTables.tabs.tabs}
          activeTab={clinicTables.tabFilter}
          onTabChange={clinicTables.handleTabFilterChange}
        />
      </div>
      {clinicTables.tabFilter === 'top-doctors' && (
        <DataTablePage
          tableId="clinic-top-doctors"
          columns={clinicTables.dentistColumns}
          data={clinicTables.dentistsData}
          isLoading={clinicTables.isLoading}
          isFetching={clinicTables.isFetching}
          labels={clinicTables.labels.topDoctors}
          advancedFilters={clinicTables.dentistAdvancedFilters}
          onSearchChange={clinicTables.onDentistSearchChange}
          columnSortMapping={clinicTables.dentistSort.columnSortMapping}
          onSortingChange={clinicTables.dentistSort.onSortingChange}
          containerClassName={tableContainerClassName}
        />
      )}
      {clinicTables.tabFilter === 'transactions' && (
        <DataTablePage
          tableId="clinic-transactions"
          columns={clinicTables.transactionColumns}
          data={clinicTables.transactionsData}
          isLoading={clinicTables.isLoading}
          isFetching={clinicTables.isFetching}
          labels={clinicTables.labels.transactions}
          advancedFilters={clinicTables.transactionAdvancedFilters}
          onSearchChange={clinicTables.onTransactionSearchChange}
          columnSortMapping={clinicTables.transactionSort.columnSortMapping}
          onSortingChange={clinicTables.transactionSort.onSortingChange}
          containerClassName={tableContainerClassName}
        />
      )}
      {clinicTables.tabFilter === 'expenses' && (
        <DataTablePage
          tableId="clinic-expenses"
          columns={clinicTables.expenseColumns}
          data={clinicTables.expensesData}
          isLoading={clinicTables.isLoading}
          isFetching={clinicTables.isFetching}
          labels={clinicTables.labels.expenses}
          advancedFilters={clinicTables.expenseAdvancedFilters}
          onSearchChange={clinicTables.onExpenseSearchChange}
          onRowClick={handleExpenseRowClick}
          columnSortMapping={clinicTables.expenseSort.columnSortMapping}
          onSortingChange={clinicTables.expenseSort.onSortingChange}
          containerClassName={tableContainerClassName}
        />
      )}
      <ExpenseDetailDialog expenseDetailDialog={expenseDetailDialog} />
    </div>
  );
}
