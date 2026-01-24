import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import type { AllCustomersTableHook } from '@/hooks/pages/_app/dashboard/all-customers-table';

interface AllCustomersTableFooterProps {
  allCustomersTable: AllCustomersTableHook;
}

export function AllCustomersTableFooter(props: AllCustomersTableFooterProps) {
  const { t } = useTranslation();
  const table = props.allCustomersTable;

  return (
    <div className="flex flex-col w-full gap-3 md:gap-3 border-t border-border-default pt-3 md:pt-4 text-sm md:text-sm text-text-secondary sm:flex-row sm:items-center sm:justify-between">
      <span className="text-center sm:text-start">
        {t('dashboard.allCustomers.pagination.summary', {
          start: table.startEntry,
          end: table.endEntry,
          total: table.filteredCount
        })}
      </span>
      <div className="flex items-center gap-2 md:gap-2 justify-center sm:justify-end">
        <Button
          variant="outline"
          className="gap-1.5 md:gap-1.5 px-3 md:px-4 ps-2.5 md:ps-3 h-9 md:h-10 text-sm md:text-sm"
          aria-label={t('dashboard.allCustomers.pagination.previousAria')}
          prefixIcon={CaretLeftIcon}
          prefixIconProps={{ className: 'size-4 md:size-4 rtl:rotate-180', weight: 'regular' }}
          disabled={!table.hasResults || table.page === 1}
          onClick={table.goToPreviousPage}
        >
          {t('dashboard.allCustomers.pagination.previous')}
        </Button>
        <Button
          variant="outline"
          className="gap-1.5 md:gap-1.5 ps-3 md:ps-4 pe-2.5 md:pe-3 h-9 md:h-10 text-sm md:text-sm"
          aria-label={t('dashboard.allCustomers.pagination.nextAria')}
          suffixIcon={CaretRightIcon}
          suffixIconProps={{ className: 'size-4 md:size-4 rtl:rotate-180', weight: 'regular' }}
          disabled={!table.hasResults || table.page === table.totalPages}
          onClick={table.goToNextPage}
        >
          {t('dashboard.allCustomers.pagination.next')}
        </Button>
      </div>
    </div>
  );
}
