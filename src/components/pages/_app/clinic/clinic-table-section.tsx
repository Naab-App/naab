import type { Expense } from '@/lib/convex/api';
import { Tabs } from '@/components/common/custom-tabs';
import { DataTablePage } from '@/components/common/data-table/data-table-page';
import { ExpenseDetailDialog } from '@/components/dialogts/pages/_app/clinic/expense-detail-dialog';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import { useClinicPage } from '@/hooks/pages/_app/clinic/clinic-page';
import { useExpenseDetailDialog } from '@/hooks/pages/_app/clinic/expense-detail-dialog';
import { cn } from '@/utils/common/cn';

export function ClinicTableSection() {
  const clinicPage = useClinicPage();
  const expenseDetailDialog = useExpenseDetailDialog();
  const { isMobile } = useBreakpoint();

  const handleExpenseRowClick = (expense: Expense) => {
    expenseDetailDialog.handleOpen(expense);
  };

  const tableContainerClassName = cn('pt-0', !isMobile && 'pb-4');

  return (
    <div className="flex flex-col flex-1 min-h-0 w-full">
      <div className="px-4 md:pt-4 shrink-0">
        <Tabs
          tabs={clinicPage.tabs.tabs}
          activeTab={clinicPage.tabFilter}
          onTabChange={clinicPage.handleTabFilterChange}
        />
      </div>
      {clinicPage.tabFilter === 'top-doctors' && (
        <DataTablePage
          tableId="clinic-top-doctors"
          columns={clinicPage.dentistColumns}
          data={clinicPage.dentistsData}
          isLoading={clinicPage.summaryIsLoading}
          isFetching={clinicPage.summaryIsFetching}
          labels={clinicPage.labels.topDoctors}
          advancedFilters={clinicPage.dentistAdvancedFilters}
          onSearchChange={clinicPage.onDentistSearchChange}
          columnSortMapping={clinicPage.dentistSort.columnSortMapping}
          onSortingChange={clinicPage.dentistSort.onSortingChange}
          containerClassName={tableContainerClassName}
        />
      )}
      {clinicPage.tabFilter === 'transactions' && (
        <DataTablePage
          tableId="clinic-transactions"
          columns={clinicPage.transactionColumns}
          data={clinicPage.transactionsData}
          isLoading={clinicPage.summaryIsLoading}
          isFetching={clinicPage.summaryIsFetching}
          labels={clinicPage.labels.transactions}
          advancedFilters={clinicPage.transactionAdvancedFilters}
          onSearchChange={clinicPage.onTransactionSearchChange}
          columnSortMapping={clinicPage.transactionSort.columnSortMapping}
          onSortingChange={clinicPage.transactionSort.onSortingChange}
          containerClassName={tableContainerClassName}
        />
      )}
      {clinicPage.tabFilter === 'expenses' && (
        <DataTablePage
          tableId="clinic-expenses"
          columns={clinicPage.expenseColumns}
          data={clinicPage.expensesData}
          isLoading={clinicPage.expensesIsLoading}
          isFetching={clinicPage.expensesIsFetching}
          labels={clinicPage.labels.expenses}
          advancedFilters={clinicPage.expenseAdvancedFilters}
          onSearchChange={clinicPage.onExpenseSearchChange}
          onRowClick={handleExpenseRowClick}
          columnSortMapping={clinicPage.expenseSort.columnSortMapping}
          onSortingChange={clinicPage.expenseSort.onSortingChange}
          containerClassName={tableContainerClassName}
        />
      )}
      <ExpenseDetailDialog expenseDetailDialog={expenseDetailDialog} />
    </div>
  );
}
