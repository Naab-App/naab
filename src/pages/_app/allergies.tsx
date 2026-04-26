import { Suspense, lazy } from 'react';
import { AllergiesTable } from '@/components/pages/_app/allergies/allergies-table';
import { useAllergiesPage } from '@/hooks/pages/_app/allergies-page';

const LazyAllergyDialog = lazy(() =>
  import('@/components/dialogts/pages/_app/allergies/allergies-dialog/allergy-dialog').then(
    (module) => ({
      default: module.AllergyDialog
    })
  )
);
const LazyDeleteAllergyDialog = lazy(() =>
  import('@/components/dialogts/pages/_app/allergies/allergies-dialog/delete-allergy-dialog').then(
    (module) => ({
      default: module.DeleteAllergyDialog
    })
  )
);

export function AllergiesPage() {
  const allergiesPage = useAllergiesPage();
  const { allergies } = allergiesPage;

  return (
    <>
      <AllergiesTable {...allergiesPage} />
      <Suspense fallback={null}>
        <LazyAllergyDialog allergyDialog={allergies.allergyDialog} />
        <LazyDeleteAllergyDialog deleteDialog={allergies.deleteDialog} />
      </Suspense>
    </>
  );
}
