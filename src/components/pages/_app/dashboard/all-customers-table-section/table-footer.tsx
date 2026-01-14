import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import type { AllCustomersTableHook } from '@/hooks/pages/_app/dashboard/all-customers-table';

interface AllCustomersTableFooterProps {
  allCustomersTable: AllCustomersTableHook;
}

interface AllCustomersTableFooterComponentProps {
  props: AllCustomersTableFooterProps;
}

export function AllCustomersTableFooter(
  props: AllCustomersTableFooterComponentProps
) {
  const { t } = useTranslation();
  const footerProps = props.props;
  const table = footerProps.allCustomersTable;

  return (
    <div className="flex flex-col w-full gap-3 border-t border-border-default pt-4 text-sm text-text-secondary sm:flex-row sm:items-center sm:justify-between">
      <span>
        {t('dashboard.allCustomers.pagination.summary', {
          start: table.startEntry,
          end: table.endEntry,
          total: table.filteredCount
        })}
      </span>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          className="gap-1 px-4 ps-3"
          aria-label={t('dashboard.allCustomers.pagination.previousAria')}
          prefixIcon={CaretLeftIcon}
          prefixIconProps={{ className: 'size-4 rtl:rotate-180', weight: 'regular' }}
          disabled={!table.hasResults || table.page === 1}
          onClick={table.goToPreviousPage}
        >
          {t('dashboard.allCustomers.pagination.previous')}
        </Button>
        <Button
          variant="outline"
          className="gap-1 ps-4 pe-3"
          aria-label={t('dashboard.allCustomers.pagination.nextAria')}
          suffixIcon={CaretRightIcon}
          suffixIconProps={{ className: 'size-4 rtl:rotate-180', weight: 'regular' }}
          disabled={!table.hasResults || table.page === table.totalPages}
          onClick={table.goToNextPage}
        >
          {t('dashboard.allCustomers.pagination.next')}
        </Button>
      </div>
    </div>
  );
}
