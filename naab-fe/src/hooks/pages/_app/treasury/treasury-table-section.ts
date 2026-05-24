import { useMemo } from 'react';
import type { DataTablePageProps } from '@/@types/common/components/data-table/data-table-page';
import type {
  DentistEarning,
  RecentTransaction
} from '@/lib/convex/data/treasury';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import { useTreasuryPage } from '@/hooks/pages/_app/treasury/treasury-page';
import { cn } from '@/utils/common/cn';

type TreasuryTableRow = DentistEarning | RecentTransaction;

export type TreasuryTableSectionHook = ReturnType<typeof useTreasuryTableSection>;

export function useTreasuryTableSection() {
  const treasuryPage = useTreasuryPage();
  const { isMobile } = useBreakpoint();

  const tableContainerClassName = cn('pt-0 md:px-6', !isMobile && 'pb-4');

  const activeDataTableProps = useMemo((): DataTablePageProps<
    TreasuryTableRow,
    unknown
  > => {
    if (treasuryPage.tabFilter === 'transactions') {
      return treasuryPage.transactionDataTableProps;
    }

    return treasuryPage.dentistDataTableProps;
  }, [
    treasuryPage.dentistDataTableProps,
    treasuryPage.tabFilter,
    treasuryPage.transactionDataTableProps
  ]);

  return {
    isLoading: treasuryPage.isLoading,
    tabs: treasuryPage.tabs,
    tabFilter: treasuryPage.tabFilter,
    handleTabFilterChange: treasuryPage.handleTabFilterChange,
    tableContainerClassName,
    activeDataTableProps
  };
}
