import type { Expense } from '@/api/expenses/types';
import { Tabs } from '@/components/common/custom-tabs';
import {
  DataTableCore,
  DataTablePagination
} from '@/components/common/data-table';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import { useDataTable } from '@/hooks/common/data-table';
import {
  useClinicTables,
  useExpenseDetailDialog
} from '@/hooks/pages/_app/clinic';
import { cn } from '@/utils/common';

import { ExpenseDetailDialog } from './expense-detail-dialog';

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

  const getCurrentLabels = () => {
    switch (clinicTables.tabFilter) {
      case 'top-doctors':
        return clinicTables.labels.topDoctors;
      case 'transactions':
        return clinicTables.labels.transactions;
      case 'expenses':
        return clinicTables.labels.expenses;
      default:
        return clinicTables.labels.topDoctors;
    }
  };

  const currentLabels = getCurrentLabels();

  const handleExpenseRowClick = (expense: Expense) => {
    expenseDetailDialog.handleOpen(expense.id);
  };

  const renderTable = () => {
    switch (clinicTables.tabFilter) {
      case 'top-doctors':
        return (
          <DataTableCore
            dataTable={dentistsDataTable}
            emptyTitle={currentLabels.emptyTitle}
            emptyDescription={currentLabels.emptyDescription}
            emptyIcon={currentLabels.emptyIcon}
          />
        );
      case 'transactions':
        return (
          <DataTableCore
            dataTable={transactionsDataTable}
            emptyTitle={currentLabels.emptyTitle}
            emptyDescription={currentLabels.emptyDescription}
            emptyIcon={currentLabels.emptyIcon}
          />
        );
      case 'expenses':
        return (
          <DataTableCore
            dataTable={expensesDataTable}
            emptyTitle={currentLabels.emptyTitle}
            emptyDescription={currentLabels.emptyDescription}
            emptyIcon={currentLabels.emptyIcon}
            onRowClick={handleExpenseRowClick}
          />
        );
      default:
        return null;
    }
  };

  const renderPagination = () => {
    switch (clinicTables.tabFilter) {
      case 'top-doctors':
        return (
          <DataTablePagination
            dataTable={dentistsDataTable}
            documentsKey={currentLabels.documentsKey}
          />
        );
      case 'transactions':
        return (
          <DataTablePagination
            dataTable={transactionsDataTable}
            documentsKey={currentLabels.documentsKey}
          />
        );
      case 'expenses':
        return (
          <DataTablePagination
            dataTable={expensesDataTable}
            documentsKey={currentLabels.documentsKey}
          />
        );
      default:
        return null;
    }
  };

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
        {renderTable()}
      </div>
      <div className="shrink-0 mt-auto">{renderPagination()}</div>
      <ExpenseDetailDialog
        isOpen={expenseDetailDialog.isOpen}
        expense={expenseDetailDialog.expense}
        isLoading={expenseDetailDialog.isLoading}
        onClose={expenseDetailDialog.handleClose}
      />
    </div>
  );
}
