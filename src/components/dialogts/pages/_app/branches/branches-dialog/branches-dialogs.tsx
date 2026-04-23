import { AddBranchDialog } from '@/components/dialogts/pages/_app/branches/branches-dialog/add-branch-dialog';
import type { BranchesPageResultHook } from '@/hooks/pages/_app/branches-page';

interface BranchesDialogsProps {
  branchesPage: BranchesPageResultHook;
}

export function BranchesDialogs(props: BranchesDialogsProps) {
  return (
    <AddBranchDialog addBranchDialog={props.branchesPage.branches.addBranchDialog} />
  );
}
