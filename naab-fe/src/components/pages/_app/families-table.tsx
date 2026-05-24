import { DataTablePage } from '@/components/common/data-table/data-table-page/data-table-page';
import type { FamiliesPageHook } from '@/hooks/pages/_app/families-page';

interface FamiliesTableProps {
  familiesPage: FamiliesPageHook;
}

export function FamiliesTable(props: FamiliesTableProps) {
  return <DataTablePage {...props.familiesPage.dataTablePageProps} />;
}
