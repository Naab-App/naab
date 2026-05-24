import { DataTablePage } from '@/components/common/data-table/data-table-page/data-table-page';
import type { AllergiesPageHook } from '@/hooks/pages/_app/allergies-page';

interface AllergiesTableProps {
  allergiesPage: AllergiesPageHook;
}

export function AllergiesTable(props: AllergiesTableProps) {
  return <DataTablePage {...props.allergiesPage.dataTablePageProps} />;
}
