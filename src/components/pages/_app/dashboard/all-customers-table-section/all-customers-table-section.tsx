import { AllCustomersTableFilters } from './filters';
import { AllCustomersTableDataTable } from './table-content';
import { AllCustomersTableFooter } from './table-footer';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAllCustomersTable } from '@/hooks/pages/_app/dashboard/all-customers-table';

export function AllCustomersTableSection() {
  const allCustomersTable = useAllCustomersTable();
  const filtersProps = { allCustomersTable };
  const tableProps = { allCustomersTable };
  const footerProps = { allCustomersTable };

  return (
    <Card className="gap-y-4">
      <CardHeader className="gap-1 pb-0">
        <CardTitle className="flex items-center gap-2 text-text-primary text-base font-semibold">
          جميع المرضى
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <AllCustomersTableFilters props={filtersProps} />
        <AllCustomersTableDataTable props={tableProps} />
        <AllCustomersTableFooter props={footerProps} />
      </CardContent>
    </Card>
  );
}
