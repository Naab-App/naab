import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import type { AllPatientsTableHook } from '@/hooks/pages/_app/dashboard/all-patients-table';

interface AllPatientsTableFooterProps {
  allPatientsTable: AllPatientsTableHook;
}

export function AllPatientsTableFooter(props: AllPatientsTableFooterProps) {
  const { t } = useTranslation();
  const { dataTable } = props.allPatientsTable;

  return (
    <div className="flex flex-row w-full items-center justify-between gap-2 md:gap-3 border-t border-border-default pt-3 md:pt-4 text-sm text-text-secondary">
      <span className="text-start shrink-0 min-w-[120px]">
        {t('dashboard.allCustomers.pagination.summary', {
          start: String(dataTable.startEntry),
          end: String(dataTable.endEntry),
          total: String(dataTable.totalRows)
        })}
      </span>
      <div className="flex items-center gap-1.5 md:gap-2">
        <Button
          variant="outline"
          size="smMd"
          aria-label={t('dashboard.allCustomers.pagination.previousAria')}
          className="inline-flex items-center justify-center gap-x-1.5"
          disabled={dataTable.totalRows === 0 || !dataTable.canGoPrevious}
          onClick={dataTable.goToPreviousPage}
        >
          <CaretLeftIcon
            className="size-4 -ms-1 shrink-0 rtl:rotate-180"
            weight="regular"
          />
          <span>{t('dashboard.allCustomers.pagination.previous')}</span>
        </Button>
        <Button
          variant="outline"
          size="smMd"
          aria-label={t('dashboard.allCustomers.pagination.nextAria')}
          className="inline-flex items-center justify-center gap-x-1.5"
          disabled={dataTable.totalRows === 0 || !dataTable.canGoNext}
          onClick={dataTable.goToNextPage}
        >
          <span>{t('dashboard.allCustomers.pagination.next')}</span>
          <CaretRightIcon
            className="size-4 shrink-0 -me-1 rtl:rotate-180"
            weight="regular"
          />
        </Button>
      </div>
    </div>
  );
}
