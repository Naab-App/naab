import { AddBranchDialog } from '@/components/dialogts/pages/_app/branches/branches-dialog/add-branch-dialog';
import { BranchesTable } from '@/components/pages/_app/branches/branches-table';
import { useBranchesPage } from '@/hooks/pages/_app/branches-page';

export function BranchesPage() {
  const branchesPage = useBranchesPage();

  return (
    <>
      <BranchesTable {...branchesPage} />
      <AddBranchDialog
        addBranchDialog={branchesPage.branches.addBranchDialog}
      />
    </>
  );
}
