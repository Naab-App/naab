import { lazy } from 'react';
import { DeferredLazyRender } from '@/components/common/deferred-lazy-render';
import { BranchesTable } from '@/components/pages/_app/branches/branches-table';
import { useBranchesPage } from '@/hooks/pages/_app/branches-page';

const loadAddBranchDialogModule = () =>
  import('@/components/dialogts/pages/_app/branches/branches-dialog/add-branch-dialog');

const LazyAddBranchDialog = lazy(() =>
  loadAddBranchDialogModule().then((module) => ({
    default: module.AddBranchDialog
  }))
);

export function BranchesPage() {
  const branchesPage = useBranchesPage();

  return (
    <>
      <BranchesTable {...branchesPage} />
      <DeferredLazyRender
        isOpen={branchesPage.branches.addBranchDialog.isOpen}
        keepMountedAfterOpen
        preloadAfterIdle
        preloadModule={loadAddBranchDialogModule}
        warmMountAfterIdle
      >
        <LazyAddBranchDialog
          addBranchDialog={branchesPage.branches.addBranchDialog}
        />
      </DeferredLazyRender>
    </>
  );
}
