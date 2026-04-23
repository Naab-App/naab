import { AllergyDialog } from '@/components/dialogts/pages/_app/allergies/allergies-dialog/allergy-dialog';
import { DeleteAllergyDialog } from '@/components/dialogts/pages/_app/allergies/allergies-dialog/delete-allergy-dialog';
import type { AllergiesPageResultHook } from '@/hooks/pages/_app/allergies-page';

interface AllergiesDialogsProps {
  allergiesPage: AllergiesPageResultHook;
}

export function AllergiesDialogs(props: AllergiesDialogsProps) {
  return (
    <>
      <AllergyDialog allergyDialog={props.allergiesPage.allergies.allergyDialog} />
      <DeleteAllergyDialog
        deleteDialog={props.allergiesPage.allergies.deleteDialog}
      />
    </>
  );
}
