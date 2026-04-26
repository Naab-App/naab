import { Suspense, lazy } from 'react';
import { BranchesTable } from '@/components/pages/_app/branches/branches-table';
import { useBranchesPage } from '@/hooks/pages/_app/branches-page';

const LazyAddBranchDialog = lazy(() =>
  import('@/components/dialogts/pages/_app/branches/branches-dialog/add-branch-dialog').then(
    (module) => ({
      default: module.AddBranchDialog
    })
  )
);

export function BranchesPage() {
  const branchesPage = useBranchesPage();

  return (
    <>
      <BranchesTable {...branchesPage} />
      <Suspense fallback={null}>
        <LazyAddBranchDialog
          addBranchDialog={branchesPage.branches.addBranchDialog}
        />
      </Suspense>
    </>
  );
}
