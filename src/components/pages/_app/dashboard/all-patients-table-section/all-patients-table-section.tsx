import { useTranslation } from 'react-i18next';

import { TableLoadingOverlay } from '@/components/common/table-loading-overlay';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { useAllPatientsTable } from '@/hooks/pages/_app/dashboard/all-patients-table';
import { cn } from '@/utils/common';

import { AllPatientsTableFilters } from './filters';
import { AllPatientsTableDataTable } from './table-content';
import { AllPatientsTableFooter } from './table-footer';

export function AllPatientsTableSection() {
  const { t } = useTranslation();
  const allPatientsTable = useAllPatientsTable();
  const isTransitioning = allPatientsTable.isPlaceholderData;

  return (
    <Card className="gap-y-2 md:gap-y-4 h-full" aria-busy={isTransitioning}>
      <CardHeader className="gap-1 pb-0 p-0 md:p-0">
        <CardTitle className="flex items-center gap-2 text-text-primary text-base md:text-base font-semibold">
          {t('dashboard.allCustomers.title')}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-2 md:gap-4 p-0 md:p-0">
        <AllPatientsTableFilters allPatientsTable={allPatientsTable} />
        <div className="relative">
          <div
            className={cn(
              'transition-opacity duration-300 ease-out',
              isTransitioning && 'opacity-40 pointer-events-none'
            )}
          >
            <AllPatientsTableDataTable allPatientsTable={allPatientsTable} />
          </div>
          <TableLoadingOverlay isActive={isTransitioning} />
        </div>
      </CardContent>
      <CardFooter
        className={cn(
          'w-full mt-auto p-0 md:p-0',
          isTransitioning && 'pointer-events-none'
        )}
      >
        <AllPatientsTableFooter allPatientsTable={allPatientsTable} />
      </CardFooter>
    </Card>
  );
}
