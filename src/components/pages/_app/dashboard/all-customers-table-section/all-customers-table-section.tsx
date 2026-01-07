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
  const filtersProps = { allCustomersTable };
  const tableProps = { allCustomersTable };
  const footerProps = { allCustomersTable };

  return (
    <Card className="gap-y-4 h-full">
      <CardHeader className="gap-1 pb-0">
        <CardTitle className="flex items-center gap-2 text-text-primary text-base font-semibold">
          {t('dashboard.allCustomers.title')}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <AllCustomersTableFilters props={filtersProps} />
        <AllCustomersTableDataTable props={tableProps} />
      </CardContent>
      <CardFooter className="w-full mt-auto">
        <AllCustomersTableFooter props={footerProps} />
      </CardFooter>
    </Card>
  );
}
