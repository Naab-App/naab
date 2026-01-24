import { useTranslation } from 'react-i18next';

import { AllCustomersTableFilters } from './filters';
import { AllCustomersTableDataTable } from './table-content';
import { AllCustomersTableFooter } from './table-footer';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { useAllCustomersTable } from '@/hooks/pages/_app/dashboard/all-customers-table';

export function AllCustomersTableSection() {
  const { t } = useTranslation();
  const allCustomersTable = useAllCustomersTable();
  return (
    <Card className="gap-y-2 md:gap-y-4 h-full">
      <CardHeader className="gap-1 pb-0 p-0 md:p-0">
        <CardTitle className="flex items-center gap-2 text-text-primary text-base md:text-base font-semibold">
          {t('dashboard.allCustomers.title')}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-2 md:gap-4 p-0 md:p-0">
        <AllCustomersTableFilters allCustomersTable={allCustomersTable} />
        <AllCustomersTableDataTable allCustomersTable={allCustomersTable} />
      </CardContent>
      <CardFooter className="w-full mt-auto p-0 md:p-0">
        <AllCustomersTableFooter allCustomersTable={allCustomersTable} />
      </CardFooter>
    </Card>
  );
}
