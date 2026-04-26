import { DeleteFamilyDialog } from '@/components/dialogts/pages/_app/families/families-dialog/delete-family-dialog';
import { FamilyDetailsDialog } from '@/components/dialogts/pages/_app/families/families-dialog/family-details-dialog';
import { FamilyDialog } from '@/components/dialogts/pages/_app/families/families-dialog/family-dialog';
import { FamiliesTable } from '@/components/pages/_app/families/families-table';
import { useFamiliesPage } from '@/hooks/pages/_app/families-page';

export function FamiliesPage() {
  const familiesPage = useFamiliesPage();
  const { families } = familiesPage;

  return (
    <>
      <FamiliesTable {...familiesPage} />
      <FamilyDialog familyDialog={families.familyDialog} />
      <DeleteFamilyDialog deleteDialog={families.deleteDialog} />
      <FamilyDetailsDialog
        isOpen={families.detailsDialog.isOpen}
        familyId={families.detailsDialog.selectedFamilyId}
        onClose={families.detailsDialog.close}
      />
    </>
  );
}
