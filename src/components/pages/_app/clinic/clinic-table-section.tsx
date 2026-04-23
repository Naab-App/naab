import type { Expense } from '@/lib/convex/api';
import { Tabs } from '@/components/common/custom-tabs';
import { DataTablePage } from '@/components/common/data-table/data-table-page';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import type { useClinicPage } from '@/hooks/pages/_app/clinic/clinic-page';
import type { ExpenseDetailDialogHook } from '@/hooks/pages/_app/clinic/expense-detail-dialog';
import { cn } from '@/utils/common/cn';

interface ClinicTableSectionProps {
  clinicPage: ReturnType<typeof useClinicPage>;
  expenseDetailDialog: ExpenseDetailDialogHook;
}

export function ClinicTableSection(props: ClinicTableSectionProps) {
  const { isMobile } = useBreakpoint();

  const handleExpenseRowClick = (expense: Expense) => {
    props.expenseDetailDialog.handleOpen(expense);
  };

  const tableContainerClassName = cn('pt-0', !isMobile && 'pb-4');

  return (
    <div className="flex flex-col flex-1 min-h-0 w-full">
      <div className="px-4 md:pt-4 shrink-0">
        <Tabs
          tabs={props.clinicPage.tabs.tabs}
          activeTab={props.clinicPage.tabFilter}
          onTabChange={props.clinicPage.handleTabFilterChange}
        />
      </div>
      {props.clinicPage.tabFilter === 'top-doctors' && (
        <DataTablePage
          tableId="clinic-top-doctors"
          columns={props.clinicPage.dentistColumns}
          data={props.clinicPage.dentistsData}
          isLoading={props.clinicPage.summaryIsLoading}
          isFetching={props.clinicPage.summaryIsFetching}
          labels={props.clinicPage.labels.topDoctors}
          advancedFilters={props.clinicPage.dentistAdvancedFilters}
          onSearchChange={props.clinicPage.onDentistSearchChange}
          columnSortMapping={props.clinicPage.dentistSort.columnSortMapping}
          onSortingChange={props.clinicPage.dentistSort.onSortingChange}
          containerClassName={tableContainerClassName}
        />
      )}
      {props.clinicPage.tabFilter === 'transactions' && (
        <DataTablePage
          tableId="clinic-transactions"
          columns={props.clinicPage.transactionColumns}
          data={props.clinicPage.transactionsData}
          isLoading={props.clinicPage.summaryIsLoading}
          isFetching={props.clinicPage.summaryIsFetching}
          labels={props.clinicPage.labels.transactions}
          advancedFilters={props.clinicPage.transactionAdvancedFilters}
          onSearchChange={props.clinicPage.onTransactionSearchChange}
          columnSortMapping={props.clinicPage.transactionSort.columnSortMapping}
          onSortingChange={props.clinicPage.transactionSort.onSortingChange}
          containerClassName={tableContainerClassName}
        />
      )}
      {props.clinicPage.tabFilter === 'expenses' && (
        <DataTablePage
          tableId="clinic-expenses"
          columns={props.clinicPage.expenseColumns}
          data={props.clinicPage.expensesData}
          isLoading={props.clinicPage.expensesIsLoading}
          isFetching={props.clinicPage.expensesIsFetching}
          labels={props.clinicPage.labels.expenses}
          advancedFilters={props.clinicPage.expenseAdvancedFilters}
          onSearchChange={props.clinicPage.onExpenseSearchChange}
          onRowClick={handleExpenseRowClick}
          columnSortMapping={props.clinicPage.expenseSort.columnSortMapping}
          onSortingChange={props.clinicPage.expenseSort.onSortingChange}
          containerClassName={tableContainerClassName}
        />
      )}
    </div>
  );
}
