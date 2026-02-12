import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import type { AllPatientsTableHook } from '@/hooks/pages/_app/dashboard/all-patients-table';

interface AllPatientsTableFooterProps {
  allPatientsTable: AllPatientsTableHook;
}

export function AllPatientsTableFooter(props: AllPatientsTableFooterProps) {
  const { t } = useTranslation();
  const table = props.allPatientsTable;

  return (
    <div className="flex flex-row w-full items-center justify-between gap-2 md:gap-3 border-t border-border-default pt-3 md:pt-4 text-sm md:text-sm text-text-secondary">
      <span className="text-start shrink-0 min-w-[120px]">
        {t('dashboard.allCustomers.pagination.summary', {
          start: String(table.startEntry),
          end: String(table.endEntry),
          total: String(table.filteredCount)
        })}
      </span>
      <div className="flex items-center gap-1.5 md:gap-2">
        <Button
          variant="outline"
          size="sm"
          className="h-8 gap-1.5 px-3"
          aria-label={t('dashboard.allCustomers.pagination.previousAria')}
          prefixIcon={CaretLeftIcon}
          prefixIconProps={{
            className: 'size-4 rtl:rotate-180',
            weight: 'regular'
          }}
          disabled={!table.hasResults || table.page === 1}
          onClick={table.goToPreviousPage}
        >
          {t('dashboard.allCustomers.pagination.previous')}
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="h-8 gap-1.5 px-3"
          aria-label={t('dashboard.allCustomers.pagination.nextAria')}
          suffixIcon={CaretRightIcon}
          suffixIconProps={{
            className: 'size-4 rtl:rotate-180',
            weight: 'regular'
          }}
          disabled={!table.hasResults || table.page === table.totalPages}
          onClick={table.goToNextPage}
        >
          {t('dashboard.allCustomers.pagination.next')}
        </Button>
      </div>
    </div>
  );
}
