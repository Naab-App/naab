import { useCallback, useMemo } from 'react';
import type { DataTablePageProps } from '@/@types/common/components/data-table/data-table-page';
import type {
  DentistEarning,
  Expense,
  RecentTransaction
} from '@/lib/convex/data/clinic';
import { useTranslation } from 'react-i18next';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import type { useClinicPage } from '@/hooks/pages/_app/clinic/clinic-page';
import type { ExpenseDetailDialogHook } from '@/hooks/pages/_app/clinic/expense-detail-dialog';
import { cn } from '@/utils/common/cn';

type ClinicTableRow = DentistEarning | RecentTransaction | Expense;

interface UseClinicTableSectionProps {
  clinicPage: ReturnType<typeof useClinicPage>;
  expenseDetailDialog: ExpenseDetailDialogHook;
}

export type ClinicTableSectionHook = ReturnType<typeof useClinicTableSection>;

export function useClinicTableSection(props: UseClinicTableSectionProps) {
  const { t } = useTranslation();
  const { isMobile } = useBreakpoint();

  const tableContainerClassName = cn('pt-0', !isMobile && 'pb-4');

  const handleExpenseRowClick = useCallback(
    (expense: Expense) => {
      props.expenseDetailDialog.openDialog(expense);
    },
    [props.expenseDetailDialog]
  );

  const expenseDataTableProps = useMemo(
    (): DataTablePageProps<Expense, unknown> => ({
      ...props.clinicPage.expenseDataTableProps,
      onRowClick: handleExpenseRowClick
    }),
    [handleExpenseRowClick, props.clinicPage.expenseDataTableProps]
  );

  const activeDataTableProps = useMemo((): DataTablePageProps<
    ClinicTableRow,
    unknown
  > => {
    switch (props.clinicPage.tabFilter) {
      case 'transactions':
        return props.clinicPage.transactionDataTableProps;
      case 'expenses':
        return expenseDataTableProps;
      default:
        return props.clinicPage.dentistDataTableProps;
    }
  }, [
    expenseDataTableProps,
    props.clinicPage.dentistDataTableProps,
    props.clinicPage.tabFilter,
    props.clinicPage.transactionDataTableProps
  ]);

  return {
    isPermissionsReady: props.clinicPage.isPermissionsReady,
    hasVisibleTabs: props.clinicPage.hasVisibleTabs,
    noSectionsTitle: t('clinic.noSections.title'),
    noSectionsDescription: t('clinic.noSections.description'),
    tabs: props.clinicPage.tabs,
    tabFilter: props.clinicPage.tabFilter,
    handleTabFilterChange: props.clinicPage.handleTabFilterChange,
    tableContainerClassName,
    activeDataTableProps
  };
}
