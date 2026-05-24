import { AddBranchDialog } from '@/components/dialogts/pages/_app/add-branch-dialog';
import { BranchesTable } from '@/components/pages/_app/branches-table';
import { useBranchesPage } from '@/hooks/pages/_app/branches-page';

export function BranchesPage() {
  const branchesPage = useBranchesPage();

  return (
    <>
      <BranchesTable branchesPage={branchesPage} />
      <AddBranchDialog
        addBranchDialog={branchesPage.branches.addBranchDialog}
      />
    </>
  );
}
