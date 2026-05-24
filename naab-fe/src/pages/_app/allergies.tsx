import { AllergyDialog } from '@/components/dialogts/pages/_app/allergies/allergies-dialog/allergy-dialog';
import { DeleteAllergyDialog } from '@/components/dialogts/pages/_app/allergies/allergies-dialog/delete-allergy-dialog';
import { AllergiesTable } from '@/components/pages/_app/allergies-table';
import { useAllergiesPage } from '@/hooks/pages/_app/allergies-page';

export function AllergiesPage() {
  const allergiesPage = useAllergiesPage();
  const { allergies } = allergiesPage;

  return (
    <>
      <AllergiesTable allergiesPage={allergiesPage} />
      <AllergyDialog allergyDialog={allergies.allergyDialog} />
      <DeleteAllergyDialog deleteDialog={allergies.deleteDialog} />
    </>
  );
}
