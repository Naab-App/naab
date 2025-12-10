import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react';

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
  const footerProps = props.props;
  const table = footerProps.allCustomersTable;

  return (
    <div className="flex flex-col gap-3 border-t border-border-default pt-4 text-sm text-text-secondary sm:flex-row sm:items-center sm:justify-between">
      <span>
        عرض {table.startEntry} - {table.endEntry} من {table.filteredCount} مريض
      </span>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          className="gap-1 px-4 ps-3"
          aria-label="الصفحة السابقة"
          prefixIcon={CaretRightIcon}
          prefixIconProps={{ className: 'size-4', weight: 'regular' }}
          disabled={!table.hasResults || table.page === 1}
          onClick={table.goToPreviousPage}
        >
          السابق
        </Button>
        <Button
          variant="outline"
          className="gap-1 ps-4 pe-3"
          aria-label="الصفحة التالية"
          suffixIcon={CaretLeftIcon}
          suffixIconProps={{ className: 'size-4', weight: 'regular' }}
          disabled={!table.hasResults || table.page === table.totalPages}
          onClick={table.goToNextPage}
        >
          التالي
        </Button>
      </div>
    </div>
  );
}
