import { DeleteFamilyDialog } from '@/components/dialogts/pages/_app/families/families-dialog/delete-family-dialog';
import { FamilyDetailsDialog } from '@/components/dialogts/pages/_app/families/families-dialog/family-details-dialog';
import { FamilyDialog } from '@/components/dialogts/pages/_app/families/families-dialog/family-dialog';
import type { FamiliesPageResultHook } from '@/hooks/pages/_app/families-page';

interface FamiliesDialogsProps {
  familiesPage: FamiliesPageResultHook;
}

export function FamiliesDialogs(props: FamiliesDialogsProps) {
  return (
    <>
      <FamilyDialog familyDialog={props.familiesPage.families.familyDialog} />
      <DeleteFamilyDialog deleteDialog={props.familiesPage.families.deleteDialog} />
      <FamilyDetailsDialog
        isOpen={props.familiesPage.families.detailsDialog.isOpen}
        familyId={props.familiesPage.families.detailsDialog.selectedFamilyId}
        onClose={props.familiesPage.families.detailsDialog.close}
      />
    </>
  );
}
