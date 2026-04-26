import type { Expense } from '@/lib/convex/data/clinic';
import { Tabs } from '@/components/common/custom-tabs';
import { DataTablePage } from '@/components/common/data-table/data-table-page/data-table-page';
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
          {...props.clinicPage.dentistDataTableProps}
          containerClassName={tableContainerClassName}
        />
      )}
      {props.clinicPage.tabFilter === 'transactions' && (
        <DataTablePage
          {...props.clinicPage.transactionDataTableProps}
          containerClassName={tableContainerClassName}
        />
      )}
      {props.clinicPage.tabFilter === 'expenses' && (
        <DataTablePage
          {...props.clinicPage.expenseDataTableProps}
          containerClassName={tableContainerClassName}
          onRowClick={handleExpenseRowClick}
        />
      )}
    </div>
  );
}
