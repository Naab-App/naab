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
    <div className="flex flex-row w-full items-center justify-between gap-2 md:gap-3 border-t border-border-default pt-3 md:pt-4 text-sm md:text-sm text-text-secondary">
      <span className="text-start shrink-0">
        {t('dashboard.allCustomers.pagination.summary', {
          start: table.startEntry,
          end: table.endEntry,
          total: table.filteredCount
        })}
      </span>
      <div className="flex items-center gap-1.5 md:gap-2">
        <Button
          variant="outline"
          size="equal"
          className="size-8 md:size-auto md:gap-1.5 md:px-4 md:ps-3 md:h-10"
          aria-label={t('dashboard.allCustomers.pagination.previousAria')}
          prefixIcon={CaretLeftIcon}
          prefixIconProps={{
            className: 'size-4 rtl:rotate-180',
            weight: 'regular'
          }}
          disabled={!table.hasResults || table.page === 1}
          onClick={table.goToPreviousPage}
        >
          <span className="hidden md:inline">
            {t('dashboard.allCustomers.pagination.previous')}
          </span>
        </Button>
        <Button
          variant="outline"
          size="equal"
          className="size-8 md:size-auto md:gap-1.5 md:ps-4 md:pe-3 md:h-10"
          aria-label={t('dashboard.allCustomers.pagination.nextAria')}
          suffixIcon={CaretRightIcon}
          suffixIconProps={{
            className: 'size-4 rtl:rotate-180',
            weight: 'regular'
          }}
          disabled={!table.hasResults || table.page === table.totalPages}
          onClick={table.goToNextPage}
        >
          <span className="hidden md:inline">
            {t('dashboard.allCustomers.pagination.next')}
          </span>
        </Button>
      </div>
    </div>
  );
}
