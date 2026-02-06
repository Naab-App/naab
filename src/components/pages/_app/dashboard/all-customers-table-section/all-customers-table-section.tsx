import { useTranslation } from 'react-i18next';

import { AllCustomersTableFilters } from './filters';
import { AllCustomersTableDataTable } from './table-content';
import { AllCustomersTableFooter } from './table-footer';
import { TableLoadingOverlay } from '@/components/common/table-loading-overlay';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { useAllCustomersTable } from '@/hooks/pages/_app/dashboard/all-customers-table';
import { cn } from '@/utils/common';

export function AllCustomersTableSection() {
  const { t } = useTranslation();
  const allCustomersTable = useAllCustomersTable();
  const isTransitioning = allCustomersTable.isPlaceholderData;

  return (
    <Card className="gap-y-2 md:gap-y-4 h-full" aria-busy={isTransitioning}>
      <CardHeader className="gap-1 pb-0 p-0 md:p-0">
        <CardTitle className="flex items-center gap-2 text-text-primary text-base md:text-base font-semibold">
          {t('dashboard.allCustomers.title')}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-2 md:gap-4 p-0 md:p-0">
        <AllCustomersTableFilters allCustomersTable={allCustomersTable} />
        <div className="relative">
          <AllCustomersTableDataTable allCustomersTable={allCustomersTable} />
          <TableLoadingOverlay isActive={isTransitioning} />
        </div>
      </CardContent>
      <CardFooter
        className={cn(
          'w-full mt-auto p-0 md:p-0 transition-opacity duration-200',
          isTransitioning && 'pointer-events-none opacity-50'
        )}
      >
        <AllCustomersTableFooter allCustomersTable={allCustomersTable} />
      </CardFooter>
    </Card>
  );
}
