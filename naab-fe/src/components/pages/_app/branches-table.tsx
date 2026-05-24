import { DataTablePage } from '@/components/common/data-table/data-table-page/data-table-page';
import type { BranchesPageHook } from '@/hooks/pages/_app/branches-page';

interface BranchesTableProps {
  branchesPage: BranchesPageHook;
}

export function BranchesTable(props: BranchesTableProps) {
  return <DataTablePage {...props.branchesPage.dataTablePageProps} />;
}
