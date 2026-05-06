import type { Expense } from '@/lib/convex/data/clinic';
import { useTranslation } from 'react-i18next';
import { DataTablePage } from '@/components/common/data-table/data-table-page/data-table-page';
import { DataTableTabsSection } from '@/components/common/data-table/data-table-tabs-section';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import type { useClinicPage } from '@/hooks/pages/_app/clinic/clinic-page';
import type { ExpenseDetailDialogHook } from '@/hooks/pages/_app/clinic/expense-detail-dialog';
import { cn } from '@/utils/common/cn';

interface ClinicTableSectionProps {
  clinicPage: ReturnType<typeof useClinicPage>;
  expenseDetailDialog: ExpenseDetailDialogHook;
}

export function ClinicTableSection(props: ClinicTableSectionProps) {
  const { t } = useTranslation();
  const { isMobile } = useBreakpoint();

  const handleExpenseRowClick = (expense: Expense) => {
    props.expenseDetailDialog.handleOpen(expense);
  };

  const tableContainerClassName = cn('pt-0', !isMobile && 'pb-4');

  if (!props.clinicPage.isPermissionsReady) {
    return null;
  }

  if (!props.clinicPage.hasVisibleTabs) {
    return (
      <div className="flex min-h-0 flex-1 items-center justify-center px-6 py-12">
        <div className="flex max-w-md flex-col items-center gap-2 text-center">
          <h2 className="text-lg font-semibold text-text-primary">
            {t('clinic.noSections.title')}
          </h2>
          <p className="text-sm text-text-secondary">
            {t('clinic.noSections.description')}
          </p>
        </div>
      </div>
    );
  }

  return (
    <DataTableTabsSection
      tabs={props.clinicPage.tabs.tabs}
      activeTab={props.clinicPage.tabFilter}
      onTabChange={props.clinicPage.handleTabFilterChange}
    >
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
    </DataTableTabsSection>
  );
}
