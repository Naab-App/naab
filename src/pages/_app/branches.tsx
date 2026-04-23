import { BranchesTable } from '@/components/pages/_app/branches/branches-table';
import { useBranchesPage } from '@/hooks/pages/_app/branches-page';

export function BranchesPage() {
  const branchesPage = useBranchesPage();

  return <BranchesTable {...branchesPage} />;
}
